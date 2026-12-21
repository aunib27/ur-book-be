import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";

/** Every book the user has finished (status = read), with what the shelf shows. RLS limits it to their own rows. */
export const getShelfBooks = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_books")
    .select("id, rating, genre_id, finished_at, book:books(title, authors, cover_url)")
    .eq("user_id", user.id)
    .eq("status", "read")
    // A personal shelf; filtering and sorting happen in the app (see bookshelf-filters.ts).
    .limit(2000);
  if (error) throw new Error(`Could not load your bookshelf: ${error.message}`);
  return (data ?? []).flatMap((row) => (row.book ? [{ ...row, book: row.book }] : []));
});
