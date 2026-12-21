"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { signup } from "@/app/(auth)/actions";
import { initialFormState } from "@/lib/auth/form-state";
import { Alert } from "@/components/ui/alert";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { FocusFirstError } from "@/components/ui/focus-first-error";

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialFormState);
  const timezoneInput = useRef<HTMLInputElement>(null);

  // Remember the reader's timezone so "books read this month" is counted by
  // their own calendar (BLUEPRINT section 5.4, profiles.timezone).
  useEffect(() => {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zone && timezoneInput.current) timezoneInput.current.value = zone;
    } catch {
      // The server falls back to UTC.
    }
  }, []);

  if (state.status === "success") {
    return (
      <div className="space-y-4" aria-live="polite">
        <Alert variant="success">
          <strong className="font-semibold">Check your email.</strong> We sent a confirmation link to{" "}
          <span className="font-medium">{state.values?.email}</span>. Open it to finish creating your account.
        </Alert>
        <p className="text-sm leading-6 text-muted">
          It can take a minute to arrive. If you don&apos;t see it, look in your spam folder. You can close this page; the
          link will bring you back here.
        </p>
        <Link href="/login" className="inline-block text-sm font-medium text-brown underline underline-offset-4 hover:text-ink">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-5">
      <FocusFirstError state={state} />
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <input ref={timezoneInput} type="hidden" name="timezone" defaultValue="UTC" />

      <TextField
        label="Your name"
        name="displayName"
        autoComplete="name"
        defaultValue={state.values?.displayName}
        error={state.fieldErrors?.displayName}
        hint="What should we call you? You can change this later."
        maxLength={50}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="At least 8 characters."
      />

      <SubmitButton pending={pending} pendingLabel="Creating your account…">
        Create account
      </SubmitButton>

      <p className="text-center text-xs leading-5 text-muted">
        Your journal is private. Nobody else can see your books, notes or reviews.
      </p>
    </form>
  );
}
