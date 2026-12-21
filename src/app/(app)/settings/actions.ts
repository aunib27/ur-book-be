"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/user";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formText } from "@/lib/validation/auth";
import { settingsSchema } from "@/lib/validation/settings";

/** Saves the signed-in user's display name and timezone (validate -> getUser -> write -> revalidate). */
export async function updateSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = {
    displayName: formText(formData, "displayName"),
    yearlyGoal: formText(formData, "yearlyGoal"),
    timezone: formText(formData, "timezone"),
  };
  const parsed = settingsSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      yearly_reading_goal: parsed.data.yearlyGoal,
      timezone: parsed.data.timezone,
    })
    .eq("id", user.id)
    .select("id");

  if (error) {
    // 23514 = check violation: the database doesn't know this timezone name.
    if (error.code === "23514") {
      return { status: "error", fieldErrors: { timezone: "That timezone isn't supported. Choose another one." }, values };
    }
    console.error("updateSettings failed", error.code);
    return { status: "error", message: "We couldn't save your settings. Please try again.", values };
  }
  if (!data?.length) return { status: "error", message: "We couldn't find your profile. Please log in again.", values };

  // The header shows the name and every page that shows "today" uses the timezone.
  revalidatePath("/", "layout");
  return { status: "success", message: "Settings saved.", values };
}
