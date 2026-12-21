"use client";

import { useActionState, useState } from "react";
import { deleteAccount } from "@/app/(app)/settings/account-actions";
import { Alert } from "@/components/ui/alert";
import { initialFormState } from "@/lib/auth/form-state";
import { DELETE_CONFIRM_WORD } from "@/lib/validation/account";
import { FocusFirstError } from "@/components/ui/focus-first-error";

// Settings > Danger zone. Two steps: press "Delete my account", then type
// DELETE and confirm. Nothing is removed until the second step succeeds.
export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteAccount, initialFormState);
  const fieldError = state.fieldErrors?.confirmation;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-input border border-danger/40 px-4 py-2 text-sm font-semibold text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        Delete my account
      </button>
    );
  }

  return (
    <form action={action} noValidate className="space-y-4">
      <FocusFirstError state={state} />
      {state.status === "error" && state.message ? <Alert variant="error">{state.message}</Alert> : null}
      <p className="text-sm leading-6">
        This permanently deletes your profile, library, reading logs, quotes, tags and any books you added by hand. It
        cannot be undone.
      </p>
      <div>
        <label htmlFor="delete-confirmation" className="mb-1 block text-sm font-medium">
          Type <span className="font-semibold">{DELETE_CONFIRM_WORD}</span> to confirm
        </label>
        <input
          id="delete-confirmation"
          name="confirmation"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          defaultValue={state.values?.confirmation ?? ""}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? "delete-confirmation-error" : undefined}
          className="w-full rounded-input border border-line bg-cream px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        />
        {fieldError ? (
          <p id="delete-confirmation-error" className="mt-1 text-sm text-danger">
            {fieldError}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-input bg-danger px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Deleting…" : "Permanently delete my account"}
        </button>
        <button type="button" disabled={pending} onClick={() => setOpen(false)} className="text-sm underline underline-offset-4">
          Cancel
        </button>
      </div>
    </form>
  );
}
