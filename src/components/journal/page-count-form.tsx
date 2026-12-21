"use client";

import { useActionState } from "react";
import { savePageCount } from "@/app/(app)/journal/page-count";
import { Alert } from "@/components/ui/alert";
import { FocusFirstError } from "@/components/ui/focus-first-error";
import { initialFormState } from "@/lib/auth/form-state";

type Props = {
  userBookId: string;
  /** The reader's own number, if they set one. */
  override: number | null;
  /** The book's page count from Open Library (may be an estimate), if any. */
  bookPageCount: number | null;
};

// "Pages in your copy": the reader's own page count for an Open Library book.
// Many editions have no page count there; this lets the progress bar and the
// statistics use the real number. Leave empty to go back to Open Library's.
export function PageCountForm({ userBookId, override, bookPageCount }: Props) {
  const [state, formAction, pending] = useActionState(savePageCount, initialFormState);
  const error = state.fieldErrors?.pageCount;
  const hint =
    bookPageCount === null
      ? "Open Library has no page count for this book. Add yours to see a progress bar."
      : `Open Library says ${bookPageCount} pages (may be an estimate from other editions). Leave empty to use it.`;

  return (
    <form action={formAction} noValidate className="space-y-3">
      <FocusFirstError state={state} />
      <input type="hidden" name="userBookId" value={userBookId} />
      <div>
        <label htmlFor={`pages-${userBookId}`} className="block text-sm font-medium text-ink">
          Pages in your copy<span className="font-normal text-muted"> (optional)</span>
        </label>
        <div className="mt-1.5 flex items-start gap-2">
          <input
            id={`pages-${userBookId}`}
            name="pageCount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            defaultValue={state.values?.pageCount ?? override?.toString() ?? ""}
            aria-invalid={error ? true : undefined}
            aria-describedby={`pages-${userBookId}-hint${error ? ` pages-${userBookId}-error` : ""}`}
            className={`w-28 rounded-input border bg-surface px-3 py-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${error ? "border-danger" : "border-line"}`}
          />
          <button
            type="submit"
            disabled={pending}
            className="rounded-input border border-line px-4 py-2 text-sm font-semibold hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-70"
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
        <p id={`pages-${userBookId}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
        {error && (
          <p id={`pages-${userBookId}-error`} className="mt-1.5 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      <div aria-live="polite">
        {state.status === "error" && state.message && <Alert variant="error">{state.message}</Alert>}
        {state.status === "success" && state.message && <Alert variant="success">{state.message}</Alert>}
      </div>
    </form>
  );
}
