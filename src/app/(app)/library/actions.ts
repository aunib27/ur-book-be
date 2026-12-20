"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getOrCreateSharedBook } from "@/lib/books/shared-book";
import { READING_STATUSES, type ReadingStatus } from "@/lib/books/status";
import { requireUser } from "@/lib/auth/user";
import { isOpenLibraryKey } from "@/lib/openlibrary/keys";
import { OpenLibraryError, openLibraryErrorMessage } from "@/lib/openlibrary/types";
import { createClient } from "@/lib/supabase/server";

export type AddBookResult =
  | { ok: true; status: ReadingStatus }
  | { ok: false; message: string; alreadyAdded?: boolean };

const addSchema = z.object({
  key: z.string().refine(isOpenLibraryKey, "That isn't a valid Open Library book."),
  status: z.enum(READING_STATUSES, "Choose a reading status."),
});

/**
 * Adds an Open Library book to the signed-in user's library.
 * Order (CLAUDE.md): validate with Zod -> getUser() -> write -> revalidatePath.
 * The browser sends only the Open Library key; the server fetches the details.
 */
export async function addOpenLibraryBook(input: { key: string; status: string }): Promise<AddBookResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid request." };
  }

  const user = await requireUser();
  const supabase = await createClient();

  let bookId: string;
  try {
    bookId = await getOrCreateSharedBook(supabase, parsed.data.key);
  } catch (error) {
    if (error instanceof OpenLibraryError) return { ok: false, message: openLibraryErrorMessage(error) };
    console.error("addOpenLibraryBook: shared book failed", error);
    return { ok: false, message: "We couldn't save that book. Please try again." };
  }

  const { error } = await supabase
    .from("user_books")
    .insert({ user_id: user.id, book_id: bookId, status: parsed.data.status });

  if (error) {
    // 23505 = unique violation: this user already has this book.
    if (error.code === "23505") {
      return { ok: false, message: "This book is already in your library.", alreadyAdded: true };
    }
    console.error("addOpenLibraryBook: user_books insert failed", error.code);
    return { ok: false, message: "We couldn't add that book. Please try again." };
  }

  revalidatePath("/library");
  revalidatePath("/home");
  return { ok: true, status: parsed.data.status };
}
