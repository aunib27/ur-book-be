"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/user";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formText } from "@/lib/validation/auth";
import { deleteAccountSchema } from "@/lib/validation/account";

/**
 * Permanently deletes the signed-in user's account and all their data.
 * Validate -> getUser -> write (database function) -> sign out -> redirect.
 * The database function takes no user id: it can only ever delete auth.uid().
 */
export async function deleteAccount(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = { confirmation: formText(formData, "confirmation") };
  const parsed = deleteAccountSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    console.error("deleteAccount failed", error.code);
    return { status: "error", message: "We couldn't delete your account. Nothing was removed. Please try again.", values };
  }

  // The session now points at a user that no longer exists; clear the cookies.
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/?account=deleted");
}
