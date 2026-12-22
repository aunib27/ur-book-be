import "server-only";
import { cache } from "react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import { effectivePageCount } from "@/lib/books/page-count";
import { createClient } from "@/lib/supabase/server";

// Reads the signed-in user's library. RLS already limits user_books to the
// caller's own rows; the explicit user_id filter is a second safety net.

/** Every book in the user's library with the fields the grid needs. */
export const getLibrary = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_books")
    .select("id, status, created_at, finished_at, current_page, page_count_override, book:books(title, authors, cover_url, page_count), user_book_tags(tag_id)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    // A personal library; filtering/sorting happens in the app (see library-filters.ts).
    .limit(2000);
  if (error) throw new Error(`Could not load your library: ${error.message}`);
  // book is never null (user_books.book_id is NOT NULL and the book is visible to its owner).
  // page_count is the reader's own number when they set one (see page-count.ts).
  return (data ?? []).flatMap((row) =>
    row.book ? [{ ...row, book: { ...row.book, page_count: effectivePageCount(row.page_count_override, row.book.page_count) } }] : [],
  );
});

/** One library entry with its full book record, or null if it isn't the user's. */
export const getLibraryEntry = cache(async (userBookId: string) => {
  if (!z.uuid().safeParse(userBookId).success) return null;
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_books")
    .select("id, status, current_page, started_at, finished_at, rating, reaction, review, genre_id, created_at, page_count_override, progress_percent, book:books(*)")
    .eq("id", userBookId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Could not load that book: ${error.message}`);
  if (!data?.book) return null;
  return { ...data, book: data.book };
});

/** The latest progress updates for one library entry, newest first. */
export const getReadingLogs = cache(async (userBookId: string, limit = 8) => {
  if (!z.uuid().safeParse(userBookId).success) return [];
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reading_logs")
    .select("id, page, pages_read, logged_on")
    .eq("user_book_id", userBookId)
    .eq("user_id", user.id)
    .order("logged_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load reading history: ${error.message}`);
  return data ?? [];
});
