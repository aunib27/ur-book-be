"use client";

import { useActionState, useId, useState } from "react";
import { updateProgress } from "@/app/(app)/journal/actions";
import { Alert } from "@/components/ui/alert";
import { initialFormState } from "@/lib/auth/form-state";
import { FocusFirstError } from "@/components/ui/focus-first-error";

type ProgressFormProps = {
  userBookId: string;
  currentPage: number;
  pageCount: number | null;
  /** Read out by screen readers after the label, to tell several forms on one page apart. */
  bookTitle?: string;
};

// "I'm on page ___": the quick progress update (also reused by the dashboard in M8).
export function ProgressForm({ userBookId, currentPage, pageCount, bookTitle }: ProgressFormProps) {
  const [state, formAction, pending] = useActionState(updateProgress, initialFormState);
  const [page, setPage] = useState(String(currentPage));
  // Unique ids, because the dashboard shows one of these forms per book.
  const fieldId = useId();
  const errorId = `${fieldId}-error`;

  // Follow the saved page when it changes (see JournalForm for why this pattern).
  const [seenPage, setSeenPage] = useState(currentPage);
  if (seenPage !== currentPage) {
    setSeenPage(currentPage);
    setPage(String(currentPage));
  }

  const percent = pageCount ? Math.min(100, Math.round((currentPage / pageCount) * 100)) : null;
  const error = state.fieldErrors?.page;

  return (
    <form action={formAction} noValidate className="space-y-4">
      <FocusFirstError state={state} />
      {percent !== null && (
        <div>
          <div className="flex justify-between text-sm text-muted">
            <span>
              Page {currentPage} of {pageCount}
            </span>
            <span>{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={`Reading progress: ${percent}%`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-sage" style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}
      {percent === null && <p className="text-sm text-muted">Current page: {currentPage}</p>}

      {state.status === "error" && state.message && <Alert variant="error">{state.message}</Alert>}
      {state.status === "success" && <Alert variant="success">{state.message}</Alert>}
      <input type="hidden" name="userBookId" value={userBookId} />

      <div className="flex items-end gap-3">
        <div className="flex-1 sm:max-w-48">
          <label htmlFor={fieldId} className="block text-sm font-medium text-ink">
            I&apos;m on page
            {bookTitle && <span className="sr-only"> in {bookTitle}</span>}
          </label>
          <input
            id={fieldId}
            name="page"
            inputMode="numeric"
            autoComplete="off"
            value={page}
            onChange={(e) => setPage(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`mt-1.5 block w-full rounded-input border bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${
              error ? "border-danger" : "border-line hover:border-sage"
            }`}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-input bg-sage px-5 py-2.5 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Saving…" : "Update"}
        </button>
      </div>
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
