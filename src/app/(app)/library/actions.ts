"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasDuplicateManualBook } from "@/lib/books/manual";
import { getOrCreateSharedBook } from "@/lib/books/shared-book";
import { READING_STATUSES, type ReadingStatus } from "@/lib/books/status";
import { requireUser } from "@/lib/auth/user";
import { isOpenLibraryKey } from "@/lib/openlibrary/keys";
import { OpenLibraryError, openLibraryErrorMessage } from "@/lib/openlibrary/types";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/auth/form-state";
import { editBookSchema, manualAddSchema } from "@/lib/validation/book";
import { fieldErrors, formText } from "@/lib/validation/auth";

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

// ---------------------------------------------------------------------------
// Manual books (BLUEPRINT 6.2) and editing (6.4)
// ---------------------------------------------------------------------------

const formFields = ["title", "subtitle", "authors", "pageCount", "publicationYear", "coverUrl", "description"] as const;

/** The text the user typed, sent back to refill the form after an error. */
function rawValues(formData: FormData, extra: string[] = []): Record<string, string> {
  const values: Record<string, string> = {};
  for (const name of [...formFields, ...extra]) values[name] = formText(formData, name);
  return values;
}

const DUPLICATE_MESSAGE = "You already have a book with this title and author in your own books.";

/** Adds a private manual book (only the title is required) to the user's library. */
export async function addManualBook(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = rawValues(formData, ["status"]);
  const parsed = manualAddSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const supabase = await createClient();
  const { status, title, subtitle, authors, pageCount, publicationYear, coverUrl, description } = parsed.data;

  try {
    if (await hasDuplicateManualBook(supabase, user.id, title, authors)) {
      return { status: "error", fieldErrors: { title: DUPLICATE_MESSAGE }, values };
    }

    const { data: book, error: bookError } = await supabase
      .from("books")
      .insert({
        source: "manual",
        created_by: user.id,
        title,
        subtitle,
        authors,
        page_count: pageCount,
        publication_year: publicationYear,
        cover_url: coverUrl,
        description,
      })
      .select("id")
      .single();
    if (bookError) throw bookError;

    const { error: linkError } = await supabase
      .from("user_books")
      .insert({ user_id: user.id, book_id: book.id, status });
    if (linkError) {
      // Don't leave an orphan private book behind.
      await supabase.from("books").delete().eq("id", book.id);
      throw linkError;
    }
  } catch (error) {
    console.error("addManualBook failed", error);
    return { status: "error", message: "We couldn't save that book. Please try again.", values };
  }

  revalidatePath("/library");
  revalidatePath("/home");
  return { status: "success", message: `“${title}” was added to your library.`, values: {} };
}

/**
 * Saves edits to a book in the user's library.
 *  - Manual book (theirs): updated in place.
 *  - Open Library book (shared): never touched. A private manual copy with the
 *    edits is created and the user's library entry is re-pointed at it, so
 *    their journal data stays attached and other readers still see the original.
 */
export async function updateBookDetails(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = rawValues(formData, ["userBookId"]);
  const parsed = editBookSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const supabase = await createClient();
  const { userBookId, title, subtitle, authors, pageCount, publicationYear, coverUrl, description } = parsed.data;
  const edits = {
    title,
    subtitle,
    authors,
    page_count: pageCount,
    publication_year: publicationYear,
    cover_url: coverUrl,
    description,
  };

  try {
    // RLS limits this to the caller's own library entry.
    const { data: entry, error: entryError } = await supabase
      .from("user_books")
      .select("id, book:books(*)")
      .eq("id", userBookId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (entryError) throw entryError;
    const current = entry?.book;
    if (!entry || !current) return { status: "error", message: "We couldn't find that book in your library.", values };

    const unchanged = (Object.keys(edits) as (keyof typeof edits)[]).every(
      (k) => JSON.stringify(edits[k]) === JSON.stringify(current[k]),
    );
    if (unchanged) return { status: "success", message: "No changes to save.", values };

    // Only when the title or first author changes can it newly collide.
    if (await hasDuplicateManualBook(supabase, user.id, title, authors, current.id)) {
      return { status: "error", fieldErrors: { title: DUPLICATE_MESSAGE }, values };
    }

    if (current.source === "manual") {
      const { error } = await supabase.from("books").update(edits).eq("id", current.id).eq("created_by", user.id);
      if (error) throw error;
    } else {
      const { data: copy, error: copyError } = await supabase
        .from("books")
        .insert({
          ...edits,
          source: "manual",
          created_by: user.id,
          isbn_13: current.isbn_13,
          isbn_10: current.isbn_10,
        })
        .select("id")
        .single();
      if (copyError) throw copyError;

      const { error: relinkError } = await supabase
        .from("user_books")
        .update({ book_id: copy.id })
        .eq("id", userBookId)
        .eq("user_id", user.id);
      if (relinkError) {
        await supabase.from("books").delete().eq("id", copy.id);
        throw relinkError;
      }
    }
  } catch (error) {
    console.error("updateBookDetails failed", error);
    return { status: "error", message: "We couldn't save your changes. Please try again.", values };
  }

  revalidatePath("/library");
  revalidatePath("/home");
  revalidatePath(`/library/${userBookId}/edit`);
  return { status: "success", message: "Your changes were saved.", values };
}
