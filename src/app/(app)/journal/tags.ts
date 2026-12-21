"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { genreIdSchema, tagNameSchema } from "@/lib/validation/organise";

// Personal tags and the genre of a book (BLUEPRINT M9). Tags belong to one
// user; the composite foreign keys stop a tag or book from being linked across users.

export type SimpleResult = { ok: true } | { ok: false; message: string };
const fail = (message: string): SimpleResult => ({ ok: false, message });
const GENERIC = "Something went wrong. Please try again.";

const lowerName = (s: string) => s.toLowerCase();

/** Adds a tag to a book, creating the tag if the user doesn't have it yet (matched ignoring case). */
export async function addTagToBook(input: { userBookId: string; name: string }): Promise<SimpleResult> {
  const id = z.uuid().safeParse(input.userBookId);
  const name = tagNameSchema.safeParse(input.name);
  if (!id.success) return fail("We couldn't find that book in your library.");
  if (!name.success) return fail(name.error.issues[0]?.message ?? "Invalid tag.");

  const user = await requireUser();
  const supabase = await createClient();

  // A user has few tags, so compare in the app: the database index is on lower(name).
  const findTag = async () => {
    const { data, error } = await supabase.from("tags").select("id, name").eq("user_id", user.id);
    if (error) throw error;
    return data.find((t) => lowerName(t.name) === lowerName(name.data)) ?? null;
  };

  try {
    let tag = await findTag();
    if (!tag) {
      const { data, error } = await supabase
        .from("tags")
        .insert({ user_id: user.id, name: name.data })
        .select("id, name")
        .single();
      if (error && error.code === "23505") tag = await findTag(); // created a moment ago in another tab
      else if (error) throw error;
      else tag = data;
    }
    if (!tag) return fail(GENERIC);

    const { error } = await supabase
      .from("user_book_tags")
      .insert({ user_id: user.id, user_book_id: id.data, tag_id: tag.id });
    if (error && error.code === "23503") return fail("We couldn't find that book in your library.");
    if (error && error.code !== "23505") throw error; // 23505 = already tagged: fine
  } catch (error) {
    console.error("addTagToBook failed", error);
    return fail(GENERIC);
  }

  revalidatePath(`/library/${id.data}`);
  revalidatePath("/library");
  revalidatePath("/settings");
  return { ok: true };
}

/** Removes a tag from one book (the tag itself stays). */
export async function removeTagFromBook(input: { userBookId: string; tagId: string }): Promise<SimpleResult> {
  const parsed = z.object({ userBookId: z.uuid(), tagId: z.uuid() }).safeParse(input);
  if (!parsed.success) return fail(GENERIC);

  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("user_book_tags")
    .delete()
    .eq("user_book_id", parsed.data.userBookId)
    .eq("tag_id", parsed.data.tagId)
    .eq("user_id", user.id);
  if (error) {
    console.error("removeTagFromBook failed", error.code);
    return fail(GENERIC);
  }

  revalidatePath(`/library/${parsed.data.userBookId}`);
  revalidatePath("/library");
  revalidatePath("/settings");
  return { ok: true };
}

/** Deletes a tag everywhere. Only the tag and its links go; the books stay (ON DELETE CASCADE on the link table). */
export async function deleteTag(input: { tagId: string }): Promise<SimpleResult> {
  const parsed = z.object({ tagId: z.uuid() }).safeParse(input);
  if (!parsed.success) return fail("We couldn't find that tag.");

  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").delete().eq("id", parsed.data.tagId).eq("user_id", user.id).select("id");
  if (error) {
    console.error("deleteTag failed", error.code);
    return fail(GENERIC);
  }
  if (!data?.length) return fail("We couldn't find that tag.");

  revalidatePath("/settings");
  revalidatePath("/library", "layout");
  return { ok: true };
}

/** Sets (or clears) the genre of one of the user's books. */
export async function setGenre(input: { userBookId: string; genreId: string }): Promise<SimpleResult> {
  const id = z.uuid().safeParse(input.userBookId);
  const genre = genreIdSchema.safeParse(input.genreId);
  if (!id.success) return fail("We couldn't find that book in your library.");
  if (!genre.success) return fail(genre.error.issues[0]?.message ?? "Choose a genre from the list.");

  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_books")
    .update({ genre_id: genre.data })
    .eq("id", id.data)
    .eq("user_id", user.id)
    .select("id");
  if (error) {
    if (error.code === "23503") return fail("Choose a genre from the list."); // unknown genre id
    console.error("setGenre failed", error.code);
    return fail(GENERIC);
  }
  if (!data?.length) return fail("We couldn't find that book in your library.");

  revalidatePath(`/library/${id.data}`);
  return { ok: true };
}
