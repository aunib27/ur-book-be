import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getOrCreateSharedBook } from "@/lib/books/shared-book";
import { OpenLibraryError, openLibraryErrorMessage } from "@/lib/openlibrary/types";
import type { ImportBookInput, ImportBookResult } from "@/lib/validation/import";
import type { Database, Json } from "@/types/database";
import { lithiumExternalId, normaliseHighlight } from "./lithium/normalise";

type Client = SupabaseClient<Database>;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Idempotency keys are computed here, never trusted from the browser. */
export const highlightExternalId = (text: string, section: string) => sha256(`h|${normaliseHighlight(text)}|${normaliseHighlight(section)}`);
export const bookmarkExternalId = (label: string, location: string | null) => sha256(`b|${normaliseHighlight(label)}|${normaliseHighlight(location ?? "")}`);

/** The reader's own private book with this exact title (case-insensitive), if any. */
async function findOwnManualBook(supabase: Client, userId: string, title: string): Promise<string | null> {
  const literal = title.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data, error } = await supabase
    .from("books")
    .select("id")
    .eq("source", "manual")
    .eq("created_by", userId)
    .ilike("title", literal)
    .limit(1);
  if (error) throw new Error(error.message);
  return data?.[0]?.id ?? null;
}

type Failure = { ok: false; message: string; retryable: boolean };

/** Open Library book (resolved by the server from the key) or private manual book. */
async function resolveBookId(supabase: Client, userId: string, book: ImportBookInput): Promise<{ ok: true; id: string } | Failure> {
  try {
    if (book.olKey) return { ok: true, id: await getOrCreateSharedBook(supabase, book.olKey) };
    const existing = await findOwnManualBook(supabase, userId, book.title);
    if (existing) return { ok: true, id: existing };
    const { data, error } = await supabase.from("books").insert({ source: "manual", created_by: userId, title: book.title, authors: [] }).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: data.id };
  } catch (error) {
    if (error instanceof OpenLibraryError) return { ok: false, message: openLibraryErrorMessage(error), retryable: error.kind !== "not_found" };
    console.error("import: could not resolve book", error instanceof Error ? error.message : error);
    return { ok: false, message: "We couldn't save this book. Try again.", retryable: true };
  }
}

const count = (v: unknown) => (typeof v === "number" ? v : 0);

/** Imports one book: resolve it, then one database transaction for everything inside it. */
export async function importOneBook(supabase: Client, userId: string, book: ImportBookInput): Promise<ImportBookResult> {
  const resolved = await resolveBookId(supabase, userId, book);
  if (!resolved.ok) return resolved;

  const payload = {
    book_id: resolved.id,
    status: book.status,
    external_source: "lithium",
    external_id: lithiumExternalId(book.title),
    progress_percent: book.progressPercent,
    quotes: book.highlights.map((h) => ({
      text: h.text,
      section_title: h.section,
      note: h.note,
      external_id: highlightExternalId(h.text, h.section),
    })),
    bookmarks: book.bookmarks.map((b) => ({
      label: b.label,
      location_label: b.location ?? "",
      external_id: bookmarkExternalId(b.label, b.location),
    })),
  } satisfies Json;

  const { data, error } = await supabase.rpc("import_lithium_book", { payload });
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    console.error("import: rpc failed", error?.code);
    return { ok: false, message: "We couldn't save this book. Try again.", retryable: true };
  }
  const r = data as Record<string, unknown>;
  return {
    ok: true,
    result: r.result === "merged" ? "merged" : "created",
    quotesAdded: count(r.quotes_added),
    quotesExisting: count(r.quotes_existing),
    quotesInvalid: count(r.quotes_invalid),
    bookmarksAdded: count(r.bookmarks_added),
    bookmarksExisting: count(r.bookmarks_existing),
    bookmarksInvalid: count(r.bookmarks_invalid),
  };
}
