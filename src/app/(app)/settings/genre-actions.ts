"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/user";
import { suggestGenreId } from "@/lib/books/auto-genre";
import { createClient } from "@/lib/supabase/server";

// Books are checked in small batches so one click stays quick and gentle on Open Library.
const BATCH = 15;

export type FillGenresResult =
  | { ok: true; filled: number; checked: number; remaining: number }
  | { ok: false; message: string };

/**
 * Fills in the genre of the signed-in user's Open Library books that have none,
 * using Open Library's subjects. Never overwrites a genre the reader chose.
 * getUser() -> read own rows -> write own rows -> revalidate.
 */
export async function fillMissingGenres(): Promise<FillGenresResult> {
  const user = await requireUser();
  const supabase = await createClient();

  // Books from Open Library that still have no genre (private manual books have no subjects to read).
  const pending = () =>
    supabase
      .from("user_books")
      .select("id, book_id, book:books!inner(source)", { count: "exact" })
      .eq("user_id", user.id)
      .is("genre_id", null)
      .eq("book.source", "openlibrary");

  const { data, error, count } = await pending().order("created_at", { ascending: false }).limit(BATCH);
  if (error) {
    console.error("fillMissingGenres read failed", error.code);
    return { ok: false, message: "We couldn't check your books. Please try again." };
  }

  let filled = 0;
  for (const row of data ?? []) {
    const genreId = await suggestGenreId(supabase, row.book_id);
    if (genreId === null) continue;
    const { data: updated } = await supabase
      .from("user_books")
      .update({ genre_id: genreId })
      .eq("id", row.id)
      .eq("user_id", user.id)
      .is("genre_id", null) // don't overwrite a genre chosen in the meantime
      .select("id");
    if (updated?.length) filled++;
  }

  revalidatePath("/library");
  revalidatePath("/bookshelf");
  revalidatePath("/statistics");
  revalidatePath("/settings");
  // Books the guess couldn't place stay "remaining"; the page explains that.
  return { ok: true, filled, checked: data?.length ?? 0, remaining: Math.max(0, (count ?? 0) - filled) };
}
