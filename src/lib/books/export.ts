import "server-only";
import { createClient } from "@/lib/supabase/server";
import { effectivePageCount } from "@/lib/books/page-count";
import { STATUS_LABELS } from "@/lib/books/status";
import { toCsv } from "@/lib/utils/csv";

const PAGE = 1000; // Supabase returns at most 1000 rows per request, so we read in pages.

type Client = Awaited<ReturnType<typeof createClient>>;

/** Reads every row of a query, 1000 at a time. */
async function readAll<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await fetchPage(from, from + PAGE - 1);
    if (error) throw new Error(`Export failed: ${error.message}`);
    all.push(...(data ?? []));
    if (!data || data.length < PAGE) return all;
  }
}

export const EXPORT_HEADER = [
  "Title", "Subtitle", "Authors", "ISBN-13", "ISBN-10", "Pages", "Publication year",
  "Status", "Current page", "Started", "Finished", "Rating (1-5)", "Reaction",
  "Genre", "Tags", "Review", "Quotes", "Added on", "Source",
] as const;

/** Builds the CSV of the signed-in user's library: one row per book. RLS limits everything to their own rows. */
export async function buildLibraryCsv(userId: string, supabase: Client): Promise<string> {
  const [books, quotes, genres] = await Promise.all([
    readAll((from, to) =>
      supabase
        .from("user_books")
        .select(
          "id, status, current_page, started_at, finished_at, rating, reaction, review, genre_id, created_at, page_count_override, book:books(title, subtitle, authors, isbn_13, isbn_10, page_count, publication_year, source), user_book_tags(tag:tags(name))",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    readAll((from, to) =>
      supabase
        .from("quotes")
        .select("user_book_id, quote_text, page_number, created_at, id")
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    supabase.from("genres").select("id, name"),
  ]);
  const genreName = new Map((genres.data ?? []).map((g) => [g.id, g.name]));
  const quotesByBook = new Map<string, string[]>();
  for (const q of quotes) {
    const text = q.page_number ? `${q.quote_text} (p. ${q.page_number})` : q.quote_text;
    quotesByBook.set(q.user_book_id, [...(quotesByBook.get(q.user_book_id) ?? []), text]);
  }

  const rows = books.map((row) => {
    const b = row.book;
    return [
      b?.title, b?.subtitle, b?.authors?.join("; "), b?.isbn_13, b?.isbn_10, effectivePageCount(row.page_count_override, b?.page_count), b?.publication_year,
      STATUS_LABELS[row.status], row.current_page, row.started_at, row.finished_at, row.rating, row.reaction,
      row.genre_id ? genreName.get(row.genre_id) : null,
      row.user_book_tags.map((t) => t.tag?.name).filter(Boolean).join("; "),
      row.review, (quotesByBook.get(row.id) ?? []).join("\n"), row.created_at.slice(0, 10),
      b?.source === "openlibrary" ? "Open Library" : "Added by hand",
    ];
  });
  return toCsv(EXPORT_HEADER, rows);
}
