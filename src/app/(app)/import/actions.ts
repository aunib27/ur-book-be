"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/user";
import { withLibraryStatus } from "@/lib/books/library-status";
import { importOneBook } from "@/lib/import/lithium-server";
import { cleanSearchTitle, lithiumExternalId, normaliseTitleForMatch } from "@/lib/import/lithium/normalise";
import { searchOpenLibrary } from "@/lib/openlibrary/search";
import { createClient } from "@/lib/supabase/server";
import { createRateLimiter } from "@/lib/utils/rate-limit";
import {
  IMPORT_CHUNK_MAX_BYTES,
  importChunkSchema,
  matchTitlesSchema,
  type ImportBookResult,
  type TitleMatch,
} from "@/lib/validation/import";

// Order everywhere (CLAUDE.md): validate with Zod -> getUser() -> write -> revalidatePath.
// Open Library is only called from here (the server). Shared catalogue rows are
// created by getOrCreateSharedBook from the confirmed key; the browser never
// sends titles or covers for shared books.

const matchLimiter = createRateLimiter({ limit: 40, windowMs: 60_000 });
const importLimiter = createRateLimiter({ limit: 300, windowMs: 60 * 60_000 });

export type MatchResponse = { ok: true; matches: TitleMatch[] } | { ok: false; message: string };

export async function matchLithiumTitles(input: { titles: string[] }): Promise<MatchResponse> {
  const parsed = matchTitlesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid request." };
  const user = await requireUser();
  const limit = matchLimiter.check(user.id);
  if (!limit.allowed) return { ok: false, message: `You're matching very quickly. Wait ${limit.retryAfterSeconds} seconds and try again.` };

  const supabase = await createClient();
  const titles = parsed.data.titles;

  // Books a previous Lithium import already created (the server's own key).
  const ids = titles.map(lithiumExternalId);
  const { data: existing, error } = await supabase
    .from("user_books")
    .select("external_id")
    .eq("user_id", user.id)
    .eq("external_source", "lithium")
    .in("external_id", ids);
  if (error) return { ok: false, message: "We couldn't check your library. Please try again." };
  const imported = new Set((existing ?? []).map((r) => r.external_id));

  const matches = await Promise.all(
    titles.map(async (title): Promise<TitleMatch> => {
      const base = { title, alreadyImported: imported.has(lithiumExternalId(title)) };
      try {
        const results = await withLibraryStatus(supabase, (await searchOpenLibrary(cleanSearchTitle(title))).slice(0, 5));
        const wanted = normaliseTitleForMatch(title);
        const candidates = results.map((r) => ({
          key: r.key,
          title: r.title,
          authors: r.authors,
          year: r.firstPublishYear,
          pageCount: r.pageCount,
          coverUrl: r.coverUrl,
          inLibrary: r.libraryStatus !== null,
        }));
        const confident = candidates.findIndex((c) => normaliseTitleForMatch(c.title) === wanted);
        return { ...base, candidates, confident: confident >= 0 ? confident : null, failed: false };
      } catch {
        return { ...base, candidates: [], confident: null, failed: true };
      }
    }),
  );
  return { ok: true, matches };
}

export type ImportResponse = { ok: true; results: ImportBookResult[] } | { ok: false; message: string };

export async function importLithiumChunk(input: unknown): Promise<ImportResponse> {
  if (JSON.stringify(input ?? null).length > IMPORT_CHUNK_MAX_BYTES + 50_000) {
    return { ok: false, message: "That batch was too large to send. Try again." };
  }
  const parsed = importChunkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Some of the data wasn't valid. Check the files and try again." };
  const user = await requireUser();
  const limit = importLimiter.check(user.id);
  if (!limit.allowed) return { ok: false, message: `You're importing very quickly. Wait ${limit.retryAfterSeconds} seconds and try again.` };

  const supabase = await createClient();
  // One book at a time: each is its own transaction, so a failure never leaves half a book.
  const results: ImportBookResult[] = [];
  for (const book of parsed.data.books) results.push(await importOneBook(supabase, user.id, book));

  revalidatePath("/library");
  revalidatePath("/home");
  revalidatePath("/bookshelf");
  revalidatePath("/statistics");
  return { ok: true, results };
}
