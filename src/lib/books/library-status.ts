import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SearchResult } from "@/lib/openlibrary/types";
import type { Database } from "@/types/database";
import type { ReadingStatus } from "./status";

export type SearchResultWithStatus = SearchResult & {
  /** The signed-in user's status for this book, or null if it isn't in their library. */
  libraryStatus: ReadingStatus | null;
};

type Row = {
  ol_edition_key: string | null;
  ol_work_key: string | null;
  user_books: { status: ReadingStatus }[];
};

/**
 * Marks which search results are already in the signed-in user's library.
 * It reads `books` joined to `user_books`; Row Level Security limits the
 * joined rows to the caller's own, so nobody sees anyone else's library.
 */
export async function withLibraryStatus(
  supabase: SupabaseClient<Database>,
  results: SearchResult[],
): Promise<SearchResultWithStatus[]> {
  const editionKeys = results.flatMap((r) => (r.editionKey ? [r.editionKey] : []));
  const workKeys = results.filter((r) => !r.editionKey).map((r) => r.workKey);

  const select = "ol_edition_key, ol_work_key, user_books(status)";
  const [byEdition, byWork] = await Promise.all([
    editionKeys.length
      ? supabase.from("books").select(select).eq("source", "openlibrary").in("ol_edition_key", editionKeys)
      : null,
    workKeys.length
      ? supabase
          .from("books")
          .select(select)
          .eq("source", "openlibrary")
          .is("ol_edition_key", null)
          .in("ol_work_key", workKeys)
      : null,
  ]);

  const statusByKey = new Map<string, ReadingStatus>();
  for (const row of [...((byEdition?.data as Row[] | null) ?? []), ...((byWork?.data as Row[] | null) ?? [])]) {
    const status = row.user_books[0]?.status;
    const key = row.ol_edition_key ?? row.ol_work_key;
    if (status && key) statusByKey.set(key, status);
  }

  return results.map((r) => ({ ...r, libraryStatus: statusByKey.get(r.key) ?? null }));
}
