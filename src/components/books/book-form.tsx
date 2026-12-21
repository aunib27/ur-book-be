"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { addManualBook, updateBookDetails } from "@/app/(app)/library/actions";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import { initialFormState } from "@/lib/auth/form-state";
import { READING_STATUSES, STATUS_LABELS } from "@/lib/books/status";
import { FocusFirstError } from "@/components/ui/focus-first-error";

export type BookFormDefaults = {
  title?: string;
  subtitle?: string;
  authors?: string;
  pageCount?: string;
  publicationYear?: string;
  coverUrl?: string;
  description?: string;
};

type BookFormProps =
  | { mode: "add"; defaults?: BookFormDefaults }
  | { mode: "edit"; userBookId: string; defaults: BookFormDefaults };

// One form for both "add a book by hand" and "edit details".
export function BookForm(props: BookFormProps) {
  // Bumping the key remounts the form, which clears it for "Add another".
  const [round, setRound] = useState(0);
  return <BookFormInner key={round} {...props} onAddAnother={() => setRound((n) => n + 1)} />;
}

function BookFormInner(props: BookFormProps & { onAddAnother: () => void }) {
  const isAdd = props.mode === "add";
  const [state, formAction, pending] = useActionState(isAdd ? addManualBook : updateBookDetails, initialFormState);

  if (isAdd && state.status === "success") {
    return (
      <div className="space-y-5" aria-live="polite">
        <Alert variant="success">{state.message}</Alert>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          <button type="button" onClick={props.onAddAnother} className="text-brown underline underline-offset-4 hover:text-ink">
            Add another book by hand
          </button>
          <Link href="/library/add" className="text-brown underline underline-offset-4 hover:text-ink">
            Search Open Library
          </Link>
          <Link href="/home" className="text-brown underline underline-offset-4 hover:text-ink">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  // After an error, refill what the user typed; otherwise use the starting values.
  const v = (name: keyof BookFormDefaults) => state.values?.[name] ?? props.defaults?.[name] ?? "";
  const err = state.fieldErrors;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <FocusFirstError state={state} />
      {state.status === "error" && state.message && <Alert variant="error">{state.message}</Alert>}
      {!isAdd && state.status === "success" && (
        <Alert variant="success">
          {state.message}{" "}
          <Link href={`/library/${props.userBookId}`} className="font-medium underline underline-offset-4">
            Back to book
          </Link>
        </Alert>
      )}
      {!isAdd && <input type="hidden" name="userBookId" value={props.userBookId} />}

      <TextField label="Title" name="title" defaultValue={v("title")} error={err?.title} maxLength={500} required />
      <TextField label="Subtitle" name="subtitle" defaultValue={v("subtitle")} error={err?.subtitle} maxLength={500} />
      <TextField
        label="Author(s)"
        name="authors"
        defaultValue={v("authors")}
        error={err?.authors}
        hint="Separate several authors with commas."
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Pages" name="pageCount" defaultValue={v("pageCount")} error={err?.pageCount} />
        <TextField label="Year published" name="publicationYear" defaultValue={v("publicationYear")} error={err?.publicationYear} />
      </div>
      <TextField
        label="Cover image web address"
        name="coverUrl"
        defaultValue={v("coverUrl")}
        error={err?.coverUrl}
        hint="Optional. Without one, the book gets a typographic cover."
      />
      <TextArea label="Description" name="description" defaultValue={v("description")} error={err?.description} />

      {isAdd && (
        <div>
          <label htmlFor="field-status" className="block text-sm font-medium text-ink">
            Reading status
          </label>
          <select
            id="field-status"
            name="status"
            defaultValue={state.values?.status ?? "want_to_read"}
            aria-invalid={err?.status ? true : undefined}
            className="mt-1.5 block w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown"
          >
            {READING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          {err?.status && <p className="mt-1.5 text-sm text-danger">{err.status}</p>}
        </div>
      )}

      <SubmitButton pending={pending} pendingLabel="Saving…">
        {isAdd ? "Add to library" : "Save changes"}
      </SubmitButton>
    </form>
  );
}
