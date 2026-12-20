import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchOpenLibraryBook } from "@/lib/openlibrary/fetch-book";
import { isEditionKey } from "@/lib/openlibrary/keys";
import type { Database } from "@/types/database";

type UserClient = SupabaseClient<Database>;

// Finds or creates the shared `books` row for an Open Library book and returns
// its id. Shared rows are visible to every user, so a book is stored once no
// matter how many people add it (BLUEPRINT 6.3). The user's own client does the
// lookups (RLS lets everyone read shared books); the admin client only does the
// single insert that users aren't allowed to do themselves.

async function findShared(
  supabase: UserClient,
  ids: { editionKey?: string | null; workKey?: string | null; isbn13?: string | null },
): Promise<string | null> {
  // Values are validated upstream (key patterns / digits only), so building
  // the filter from them is safe.
  // Identity (BLUEPRINT 6.3): edition key first, then ISBN-13; a work key only
  // identifies a row that has no edition key (the unique index works the same way).
  const filters = [
    ids.editionKey ? `ol_edition_key.eq.${ids.editionKey}` : null,
    ids.isbn13 ? `isbn_13.eq.${ids.isbn13}` : null,
    !ids.editionKey && ids.workKey ? `and(ol_work_key.eq.${ids.workKey},ol_edition_key.is.null)` : null,
  ].filter(Boolean);
  if (filters.length === 0) return null;

  const { data, error } = await supabase
    .from("books")
    .select("id")
    .eq("source", "openlibrary")
    .or(filters.join(","))
    .limit(1);
  if (error) throw new Error(`Shared book lookup failed: ${error.message}`);
  return data?.[0]?.id ?? null;
}

export async function getOrCreateSharedBook(supabase: UserClient, key: string): Promise<string> {
  // 1. Cheap path: someone already added exactly this key.
  const quick = await findShared(supabase, isEditionKey(key) ? { editionKey: key } : { workKey: key });
  if (quick) return quick;

  // 2. Not stored yet: fetch the details from Open Library (server-side).
  const book = await fetchOpenLibraryBook(key);

  // 3. A different edition of the same work, or the same ISBN, may exist.
  const existing = await findShared(supabase, {
    editionKey: book.ol_edition_key,
    workKey: book.ol_work_key,
    isbn13: book.isbn_13,
  });
  if (existing) return existing;

  // 4. Insert it (admin client: the one thing it is allowed to do).
  const admin = createAdminClient();
  const { data, error } = await admin.from("books").insert(book).select("id").single();
  if (!error) return data.id;

  // Two people added the same new book at the same moment: use the winner's row.
  if (error.code === "23505") {
    const winner = await findShared(supabase, {
      editionKey: book.ol_edition_key,
      workKey: book.ol_work_key,
      isbn13: book.isbn_13,
    });
    if (winner) return winner;
  }
  throw new Error(`Could not save the book: ${error.message}`);
}
