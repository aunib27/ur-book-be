"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/(auth)/actions";
import { initialFormState } from "@/lib/auth/form-state";
import { Alert } from "@/components/ui/alert";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextField } from "@/components/ui/text-field";
import { FocusFirstError } from "@/components/ui/focus-first-error";

type LoginFormProps = {
  /** Where to go after logging in (already checked to be a safe local path). */
  next?: string;
  /** True when the person arrived from an email link that didn't work. */
  linkError?: boolean;
};

export function LoginForm({ next, linkError }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(login, initialFormState);

  return (
    <form action={formAction} noValidate className="space-y-5">
      <FocusFirstError state={state} />
      {linkError && state.status === "idle" && (
        <Alert variant="error">
          That email link is invalid or has expired. Log in below, or use &ldquo;Forgot your password?&rdquo; to get a
          new link.
        </Alert>
      )}
      {state.message && <Alert variant="error">{state.message}</Alert>}
      {next && <input type="hidden" name="next" value={next} />}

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
        autoComplete="current-password"
        error={state.fieldErrors?.password}
      />

      <div className="text-right">
        <Link href="/forgot-password" className="inline-block py-1.5 text-sm font-medium text-brown underline underline-offset-4 hover:text-ink">
          Forgot your password?
        </Link>
      </div>

      <SubmitButton pending={pending} pendingLabel="Logging in…">
        Log in
      </SubmitButton>
    </form>
  );
}
