"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/user";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formText } from "@/lib/validation/auth";
import { addQuoteSchema, updateQuoteSchema } from "@/lib/validation/organise";

// Quotes on a book (BLUEPRINT M9). validate -> getUser() -> write -> revalidatePath.
// The composite foreign key (user_book_id, user_id) means a quote can only be
// attached to the caller's own library entry, even with a forged id.

const NOT_FOUND = "We couldn't find that book in your library.";

export async function addQuote(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = Object.fromEntries(["userBookId", "quoteText", "pageNumber", "note"].map((n) => [n, formText(formData, n)]));
  const parsed = addQuoteSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const supabase = await createClient();
  const { userBookId, quoteText, pageNumber, note } = parsed.data;

  const { error } = await supabase
    .from("quotes")
    .insert({ user_id: user.id, user_book_id: userBookId, quote_text: quoteText, page_number: pageNumber, note });
  if (error) {
    // 23503 = foreign key violation: not one of the caller's library entries.
    if (error.code === "23503") return { status: "error", message: NOT_FOUND, values };
    console.error("addQuote failed", error.code);
    return { status: "error", message: "We couldn't save that quote. Please try again.", values };
  }

  revalidatePath(`/library/${userBookId}`);
  return { status: "success", message: "Quote saved.", values: {} };
}

export async function updateQuote(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = Object.fromEntries(["quoteId", "quoteText", "pageNumber", "note"].map((n) => [n, formText(formData, n)]));
  const parsed = updateQuoteSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const supabase = await createClient();
  const { quoteId, quoteText, pageNumber, note } = parsed.data;

  const { data, error } = await supabase
    .from("quotes")
    .update({ quote_text: quoteText, page_number: pageNumber, note })
    .eq("id", quoteId)
    .eq("user_id", user.id)
    .select("user_book_id");
  if (error) {
    console.error("updateQuote failed", error.code);
    return { status: "error", message: "We couldn't save your changes. Please try again.", values };
  }
  if (!data?.length) return { status: "error", message: "We couldn't find that quote.", values };

  revalidatePath(`/library/${data[0].user_book_id}`);
  return { status: "success", message: "Quote updated.", values };
}

export async function deleteQuote(input: { quoteId: string }): Promise<{ ok: boolean; message?: string }> {
  const parsed = z.object({ quoteId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "We couldn't find that quote." };

  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quotes")
    .delete()
    .eq("id", parsed.data.quoteId)
    .eq("user_id", user.id)
    .select("user_book_id");
  if (error) {
    console.error("deleteQuote failed", error.code);
    return { ok: false, message: "We couldn't delete that quote. Please try again." };
  }
  if (!data?.length) return { ok: false, message: "We couldn't find that quote." };

  revalidatePath(`/library/${data[0].user_book_id}`);
  return { ok: true };
}
