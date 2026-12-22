"use client";

import { useActionState, useState, useTransition } from "react";
import { addQuote, deleteQuote, updateQuote } from "@/app/(app)/journal/quotes";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import { initialFormState } from "@/lib/auth/form-state";
import { FocusFirstError } from "@/components/ui/focus-first-error";

export type QuoteData = { id: string; quote_text: string; page_number: number | null; note: string | null; section_title?: string | null };

const linkButton =
  "inline-flex min-h-11 min-w-11 items-center justify-center text-sm font-medium text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

export function QuoteSection({ userBookId, quotes }: { userBookId: string; quotes: QuoteData[] }) {
  return (
    <div className="space-y-6">
      <AddQuoteForm userBookId={userBookId} />
      {quotes.length === 0 ? (
        <p className="text-sm text-muted">No quotes yet. Save a line you loved and it will appear here.</p>
      ) : (
        <ul className="space-y-5">
          {quotes.map((q) => (
            <li key={q.id}>
              <QuoteItem quote={q} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AddQuoteForm({ userBookId }: { userBookId: string }) {
  // Bumping the key remounts the form after a save, which clears it.
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <p role="status" className="mb-2 min-h-5 text-sm text-ink">
        {saved ? "Quote saved." : ""}
      </p>
      <AddQuoteFormInner
        key={round}
        userBookId={userBookId}
        onSaved={() => {
          setSaved(true);
          setRound((n) => n + 1);
        }}
      />
    </div>
  );
}

function AddQuoteFormInner({ userBookId, onSaved }: { userBookId: string; onSaved: () => void }) {
  const [state, formAction, pending] = useActionState(addQuote, initialFormState);
  const [announced, setAnnounced] = useState(false);
  const err = state.fieldErrors;

  if (state.status === "success" && !announced) {
    // Show the confirmation once, then hand back a fresh empty form.
    setAnnounced(true);
    queueMicrotask(onSaved);
  }

  return (
    <form action={formAction} noValidate className="space-y-4 rounded-card border border-line bg-cream p-4">
      <FocusFirstError state={state} />
      <h3 className="font-serif text-lg font-semibold">Add a quote</h3>
      {state.status === "error" && state.message && <Alert variant="error">{state.message}</Alert>}
      <input type="hidden" name="userBookId" value={userBookId} />
      <QuoteFields values={state.values} errors={err} requiredText />
      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save quote
      </SubmitButton>
    </form>
  );
}

function QuoteFields({
  values,
  errors,
  requiredText,
  idPrefix = "new",
}: {
  values?: Record<string, string>;
  errors?: Record<string, string>;
  requiredText?: boolean;
  idPrefix?: string;
}) {
  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-quoteText`} className="block text-sm font-medium text-ink">
          Quote
        </label>
        <textarea
          id={`${idPrefix}-quoteText`}
          name="quoteText"
          rows={4}
          defaultValue={values?.quoteText ?? ""}
          required={requiredText}
          aria-invalid={errors?.quoteText ? true : undefined}
          aria-describedby={errors?.quoteText ? `${idPrefix}-quoteText-error` : undefined}
          className={`mt-1.5 block w-full rounded-input border bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${
            errors?.quoteText ? "border-danger" : "border-line hover:border-sage"
          }`}
        />
        {errors?.quoteText && (
          <p id={`${idPrefix}-quoteText-error`} className="mt-1.5 text-sm text-danger">
            {errors.quoteText}
          </p>
        )}
      </div>
      <TextField label="Page" name="pageNumber" id={`${idPrefix}-pageNumber`} defaultValue={values?.pageNumber ?? ""} error={errors?.pageNumber} />
      <TextArea label="Your note" name="note" id={`${idPrefix}-note`} defaultValue={values?.note ?? ""} error={errors?.note} rows={3} />
    </>
  );
}

function QuoteItem({ quote }: { quote: QuoteData }) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (mode === "edit") return <EditQuote quote={quote} onDone={() => setMode("view")} />;

  return (
    <article className="rounded-card border border-line bg-surface p-4">
      <blockquote className="border-l-4 border-sage pl-4 font-serif text-lg leading-7 wrap-anywhere whitespace-pre-line">
        {quote.quote_text}
      </blockquote>
      {quote.section_title && <p className="mt-2 text-sm text-muted wrap-anywhere">{quote.section_title}</p>}
      {quote.page_number && <p className="mt-2 text-sm text-muted">Page {quote.page_number}</p>}
      {quote.note && <p className="mt-3 text-sm leading-6 wrap-anywhere whitespace-pre-line text-ink">{quote.note}</p>}

      {mode === "confirm" ? (
        <div role="group" aria-label="Confirm delete" className="mt-4 rounded-input border border-danger/30 bg-danger-soft p-3">
          <p className="text-sm text-ink">Delete this quote? This can&apos;t be undone.</p>
          <div className="mt-2 flex gap-4">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await deleteQuote({ quoteId: quote.id });
                  if (!result.ok) setError(result.message ?? "Something went wrong.");
                })
              }
              className="inline-flex min-h-11 items-center text-sm font-semibold text-danger underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:opacity-70"
            >
              {pending ? "Deleting…" : "Yes, delete"}
            </button>
            <button type="button" disabled={pending} onClick={() => setMode("view")} className={linkButton}>
              Cancel
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-2 flex gap-3">
          <button type="button" onClick={() => setMode("edit")} className={linkButton}>
            Edit
          </button>
          <button type="button" onClick={() => setMode("confirm")} className={linkButton}>
            Delete
          </button>
        </div>
      )}
    </article>
  );
}

function EditQuote({ quote, onDone }: { quote: QuoteData; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(updateQuote, initialFormState);
  const [closed, setClosed] = useState(false);
  if (state.status === "success" && !closed) {
    setClosed(true);
    queueMicrotask(onDone);
  }

  const defaults = {
    quoteText: quote.quote_text,
    pageNumber: quote.page_number?.toString() ?? "",
    note: quote.note ?? "",
  };

  return (
    <form action={formAction} noValidate className="space-y-4 rounded-card border border-sage bg-cream p-4">
      <FocusFirstError state={state} />
      {state.status === "error" && state.message && <Alert variant="error">{state.message}</Alert>}
      <input type="hidden" name="quoteId" value={quote.id} />
      <QuoteFields values={state.values ?? defaults} errors={state.fieldErrors} idPrefix={`q-${quote.id}`} requiredText />
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-40">
          <SubmitButton pending={pending} pendingLabel="Saving…">
            Save
          </SubmitButton>
        </div>
        <button type="button" onClick={onDone} className={linkButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}
