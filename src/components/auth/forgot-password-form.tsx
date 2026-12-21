"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPassword } from "@/app/(auth)/actions";
import { initialFormState } from "@/lib/auth/form-state";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { FocusFirstError } from "@/components/ui/focus-first-error";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPassword, initialFormState);

  if (state.status === "success") {
    return (
      <div className="space-y-4" aria-live="polite">
        <Alert variant="success">
          If an account exists for <span className="font-medium">{state.values?.email}</span>, we&apos;ve sent a link to
          reset the password.
        </Alert>
        <p className="text-sm leading-6 text-muted">
          The link works once and expires after a while. Check your spam folder if it doesn&apos;t arrive.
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
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <SubmitButton pending={pending} pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}
