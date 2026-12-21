import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { guessGenreSlug } from "@/lib/openlibrary/genre";
import { fetchSubjects } from "@/lib/openlibrary/subjects";
import type { Database } from "@/types/database";

type UserClient = SupabaseClient<Database>;

const MAX_WAIT_MS = 5000;

/**
 * Suggests a genre id for a shared Open Library book, from Open Library's own
 * subjects. Returns null when the book isn't from Open Library, nothing is
 * convincing, or Open Library is slow or down: adding a book must never fail
 * (or wait long) because of the genre guess.
 */
export async function suggestGenreId(supabase: UserClient, bookId: string): Promise<number | null> {
  const guess = async (): Promise<number | null> => {
    const { data: book } = await supabase
      .from("books")
      .select("source, ol_work_key, ol_edition_key")
      .eq("id", bookId)
      .maybeSingle();
    if (!book || book.source !== "openlibrary") return null;

    const slug = guessGenreSlug(await fetchSubjects({ workKey: book.ol_work_key, editionKey: book.ol_edition_key }));
    if (!slug) return null;

    const { data: genre } = await supabase.from("genres").select("id").eq("slug", slug).maybeSingle();
    return genre?.id ?? null;
  };

  try {
    return await Promise.race([guess(), new Promise<null>((resolve) => setTimeout(() => resolve(null), MAX_WAIT_MS))]);
  } catch {
    return null;
  }
}
