import { z } from "zod";

// Zod schemas for every auth form (BLUEPRINT section 4: validate all input).
// The messages are written for the person filling in the form.

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter a valid email address, like name@example.com."));

// 72 is the longest password the hashing algorithm Supabase uses will read.
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

function isValidTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const signupSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(50, "Keep your name to 50 characters or fewer.")
    .transform((value) => (value === "" ? undefined : value)),
  email,
  password: newPassword,
  // Sent by the browser. Anything odd quietly becomes UTC (the database also
  // double-checks it), because a wrong timezone is not worth blocking signup.
  timezone: z
    .string()
    .refine(isValidTimeZone)
    .catch("UTC"),
});

export const loginSchema = z.object({
  email,
  // No strength rules here: only check that something was typed.
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: newPassword,
    confirmPassword: z.string().min(1, "Type your new password again."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two passwords don't match.",
  });

// Turns a failed parse into { fieldName: "first message" } for the form.
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in result)) result[key] = issue.message;
  }
  return result;
}

// FormData.get() can return a File or null; auth fields are always text.
export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
