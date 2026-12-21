"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/user";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formText } from "@/lib/validation/auth";
import { pageCountSchema } from "@/lib/validation/page-count";

/**
 * Saves the reader's own page count for one of their books (or clears it).
 * Validate -> getUser -> write -> revalidate. Only the owner's row can change (RLS + user_id filter).
 */
export async function savePageCount(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = { userBookId: formText(formData, "userBookId"), pageCount: formText(formData, "pageCount") };
  const parsed = pageCountSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_books")
    .update({ page_count_override: parsed.data.pageCount })
    .eq("id", parsed.data.userBookId)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    console.error("savePageCount failed", error.code);
    return { status: "error", message: "We couldn't save the page count. Please try again.", values };
  }
  if (!data?.length) return { status: "error", message: "We couldn't find that book in your library.", values };

  revalidatePath(`/library/${parsed.data.userBookId}`);
  revalidatePath("/home");
  revalidatePath("/statistics");
  return {
    status: "success",
    message: parsed.data.pageCount === null ? "Using Open Library's page count." : "Page count saved.",
    values,
  };
}
