import "server-only";
import { cache } from "react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";

// Reads for quotes, tags and genres on the signed-in user's books (BLUEPRINT M9).
// RLS limits every query to the caller's own rows; the explicit user_id
// filters are a second safety net.

/** The fixed genre list (shared, read-only). */
export const getGenres = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("genres").select("id, name").order("name");
  if (error) throw new Error(`Could not load genres: ${error.message}`);
  return data ?? [];
});

/** All of the user's tags with how many of their books use each. */
export const getUserTags = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, user_book_tags(count)")
    .eq("user_id", user.id)
    .order("name");
  if (error) throw new Error(`Could not load tags: ${error.message}`);
  return (data ?? [])
    .map((t) => ({ id: t.id, name: t.name, bookCount: t.user_book_tags[0]?.count ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
});

/** Tags on one library entry. */
export const getEntryTags = cache(async (userBookId: string) => {
  if (!z.uuid().safeParse(userBookId).success) return [];
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_book_tags")
    .select("tag:tags(id, name)")
    .eq("user_book_id", userBookId)
    .eq("user_id", user.id);
  if (error) throw new Error(`Could not load tags: ${error.message}`);
  return (data ?? [])
    .flatMap((row) => (row.tag ? [row.tag] : []))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
});

/** Quotes saved for one library entry, newest first. */
export const getQuotes = cache(async (userBookId: string) => {
  if (!z.uuid().safeParse(userBookId).success) return [];
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quotes")
    .select("id, quote_text, page_number, note, section_title")
    .eq("user_book_id", userBookId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load quotes: ${error.message}`);
  return data ?? [];
});

/** Bookmarks imported from other apps (read-only list on the book page). */
export const getBookmarks = cache(async (userBookId: string) => {
  if (!z.uuid().safeParse(userBookId).success) return [];
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("book_bookmarks")
    .select("id, label, location_label")
    .eq("user_book_id", userBookId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load bookmarks: ${error.message}`);
  return data ?? [];
});
