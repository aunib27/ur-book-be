"use client";

import { useActionState } from "react";
import { resetPassword } from "@/app/(auth)/actions";
import { initialFormState } from "@/lib/auth/form-state";
import { Alert } from "@/components/ui/alert";
import { PasswordField } from "@/components/ui/password-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FocusFirstError } from "@/components/ui/focus-first-error";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPassword, initialFormState);

  return (
    <form action={formAction} noValidate className="space-y-5">
      <FocusFirstError state={state} />
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="At least 8 characters."
      />
      <PasswordField
        label="Repeat new password"
        name="confirmPassword"
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}
