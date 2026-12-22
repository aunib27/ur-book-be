"use server";

import { revalidatePath } from "next/cache";
import { getProfile, requireUser } from "@/lib/auth/user";
import { effectivePageCount } from "@/lib/books/page-count";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/utils/dates";
import { fieldErrors, formText } from "@/lib/validation/auth";
import { journalSchema, progressSchema } from "@/lib/validation/journal";

// Journal writes (BLUEPRINT M7). Every action follows the project rule:
// validate with Zod -> getUser() -> write -> revalidatePath. RLS and the
// composite foreign keys make a forged userBookId harmless; the explicit
// user_id filters are a second safety net.

function refresh(userBookId: string) {
  revalidatePath(`/library/${userBookId}`);
  revalidatePath("/library");
  revalidatePath("/home");
}

/** Saves rating, reaction, review and the start/finish dates. */
export async function saveJournal(_previous: FormState, formData: FormData): Promise<FormState> {
  const names = ["userBookId", "rating", "reaction", "review", "startedAt", "finishedAt"];
  const values = Object.fromEntries(names.map((n) => [n, formText(formData, n)]));

  const parsed = journalSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const supabase = await createClient();
  const { userBookId, rating, reaction, review, startedAt, finishedAt } = parsed.data;

  const { data, error } = await supabase
    .from("user_books")
    .update({ rating, reaction, review, started_at: startedAt, finished_at: finishedAt })
    .eq("id", userBookId)
    .eq("user_id", user.id)
    .select("id");
  if (error) {
    console.error("saveJournal failed", error.code);
    return { status: "error", message: "We couldn't save your journal. Please try again.", values };
  }
  if (!data?.length) return { status: "error", message: "We couldn't find that book in your library.", values };

  refresh(userBookId);
  return { status: "success", message: "Journal saved.", values };
}

/**
 * Records progress: writes a reading log row (pages_read = the increase since
 * the last page, never negative) and moves the book's current page. Starting a
 * book from "Want to Read" also marks it Currently Reading with today as the
 * start date.
 */
export async function updateProgress(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = { userBookId: formText(formData, "userBookId"), page: formText(formData, "page") };
  const parsed = progressSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const profile = await getProfile();
  const supabase = await createClient();
  const { userBookId, page } = parsed.data;

  const { data: entry, error: readError } = await supabase
    .from("user_books")
    .select("id, status, current_page, started_at, page_count_override, book:books(page_count)")
    .eq("id", userBookId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) {
    console.error("updateProgress read failed", readError.code);
    return { status: "error", message: "We couldn't save your progress. Please try again.", values };
  }
  if (!entry) return { status: "error", message: "We couldn't find that book in your library.", values };

  const pageCount = effectivePageCount(entry.page_count_override, entry.book?.page_count);
  if (pageCount && page > pageCount) {
    return { status: "error", fieldErrors: { page: `This book has ${pageCount} pages.` }, values };
  }
  if (page === entry.current_page) {
    return { status: "success", message: `You're already on page ${page}.`, values };
  }

  const today = todayIn(profile?.timezone);
  const pagesRead = Math.max(0, page - entry.current_page);

  const { data: log, error: logError } = await supabase
    .from("reading_logs")
    .insert({ user_id: user.id, user_book_id: userBookId, page, pages_read: pagesRead, logged_on: today })
    .select("id")
    .single();
  if (logError) {
    console.error("updateProgress log failed", logError.code);
    return { status: "error", message: "We couldn't save your progress. Please try again.", values };
  }

  const starting = entry.status === "want_to_read";
  const { error: updateError } = await supabase
    .from("user_books")
    .update({
      current_page: page,
      // A real page replaces any imported percentage, so the two never disagree.
      progress_percent: null,
      ...(starting ? { status: "currently_reading" as const, started_at: entry.started_at ?? today } : {}),
    })
    .eq("id", userBookId)
    .eq("user_id", user.id);
  if (updateError) {
    console.error("updateProgress update failed", updateError.code);
    await supabase.from("reading_logs").delete().eq("id", log.id); // keep log and page in step
    return { status: "error", message: "We couldn't save your progress. Please try again.", values };
  }

  refresh(userBookId);
  return {
    status: "success",
    message: pagesRead > 0 ? `Saved: page ${page} (+${pagesRead} ${pagesRead === 1 ? "page" : "pages"}).` : `Saved: page ${page}.`,
    values: { userBookId, page: String(page) },
  };
}
