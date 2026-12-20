"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/user";
import { authErrorMessage } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/redirect";
import { getSiteUrl } from "@/lib/auth/site-url";
import type { FormState } from "@/lib/auth/form-state";
import {
  fieldErrors,
  forgotPasswordSchema,
  formText,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validation/auth";

// Every action follows the project rule: validate with Zod -> talk to
// Supabase -> redirect or return a message for the form. Passwords are never
// returned to the browser.

export async function signup(_previous: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    displayName: formText(formData, "displayName"),
    email: formText(formData, "email"),
    password: formText(formData, "password"),
    timezone: formText(formData, "timezone"),
  };
  const values = { displayName: raw.displayName, email: raw.email };

  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  }

  const { displayName, email, password, timezone } = parsed.data;
  const supabase = await createClient();
  const siteUrl = await getSiteUrl();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Read by the database trigger that creates the profile row.
      data: { display_name: displayName ?? "", timezone },
      emailRedirectTo: `${siteUrl}/auth/confirm?next=/home`,
    },
  });

  if (error) {
    return { status: "error", message: authErrorMessage(error), values };
  }

  // Only happens if email confirmation is switched off in Supabase.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/home");
  }

  // Same answer whether or not the address already had an account, so the
  // form can't be used to find out who is registered.
  return { status: "success", values: { email } };
}

export async function login(_previous: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    email: formText(formData, "email"),
    password: formText(formData, "password"),
  };
  const next = safeNextPath(formText(formData, "next"));
  const values = { email: raw.email };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { status: "error", message: authErrorMessage(error), values };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function forgotPassword(_previous: FormState, formData: FormData): Promise<FormState> {
  const raw = { email: formText(formData, "email") };
  const values = { email: raw.email };

  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const siteUrl = await getSiteUrl();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/confirm?next=/reset-password`,
  });

  // Only tell the person about rate limits. Every other outcome gets the same
  // reply, so the form can't reveal which emails have accounts.
  if (error && (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit")) {
    return { status: "error", message: authErrorMessage(error), values };
  }

  return { status: "success", values: { email: parsed.data.email } };
}

export async function resetPassword(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formText(formData, "password"),
    confirmPassword: formText(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error) };
  }

  // The emailed link signs the person in; confirm that really happened.
  const user = await getUser();
  if (!user) {
    return {
      status: "error",
      message: "This reset link has expired or was already used. Please request a new one.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { status: "error", message: authErrorMessage(error) };
  }

  revalidatePath("/", "layout");
  redirect("/home");
}
