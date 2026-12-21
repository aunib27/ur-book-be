"use client";

import { useActionState, useState } from "react";
import { saveJournal } from "@/app/(app)/journal/actions";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextArea } from "@/components/ui/text-area";
import { TextField } from "@/components/ui/text-field";
import { initialFormState } from "@/lib/auth/form-state";
import { StarRating } from "./star-rating";
import { FocusFirstError } from "@/components/ui/focus-first-error";

type JournalFormProps = {
  userBookId: string;
  rating: number | null;
  reaction: string | null;
  review: string | null;
  startedAt: string | null;
  finishedAt: string | null;
};

export function JournalForm(props: JournalFormProps) {
  const [state, formAction, pending] = useActionState(saveJournal, initialFormState);
  const [rating, setRating] = useState(props.rating);
  const [startedAt, setStartedAt] = useState(props.startedAt ?? "");
  const [finishedAt, setFinishedAt] = useState(props.finishedAt ?? "");

  // When a saved value changes elsewhere (e.g. the status selector fills in a
  // finish date), show the new value. Each field is synced on its own, so a
  // refresh after saving one field never overwrites another the user is typing.
  // Comparing with the previous props during render is React's recommended
  // way to do this without an effect.
  const [seenRating, setSeenRating] = useState(props.rating);
  if (seenRating !== props.rating) {
    setSeenRating(props.rating);
    setRating(props.rating);
  }
  const [seenStarted, setSeenStarted] = useState(props.startedAt);
  if (seenStarted !== props.startedAt) {
    setSeenStarted(props.startedAt);
    setStartedAt(props.startedAt ?? "");
  }
  const [seenFinished, setSeenFinished] = useState(props.finishedAt);
  if (seenFinished !== props.finishedAt) {
    setSeenFinished(props.finishedAt);
    setFinishedAt(props.finishedAt ?? "");
  }

  const err = state.fieldErrors;
  const typed = (name: string, fallback: string | null) => state.values?.[name] ?? fallback ?? "";

  return (
    <form action={formAction} noValidate className="space-y-5">
      <FocusFirstError state={state} />
      {state.status === "error" && state.message && <Alert variant="error">{state.message}</Alert>}
      {state.status === "success" && <Alert variant="success">{state.message}</Alert>}
      <input type="hidden" name="userBookId" value={props.userBookId} />

      <div>
        <StarRating name="rating" value={rating} onChange={setRating} />
        {err?.rating && <p className="mt-1.5 text-sm text-danger">{err.rating}</p>}
      </div>

      <TextField
        label="One-line reaction"
        name="reaction"
        defaultValue={typed("reaction", props.reaction)}
        error={err?.reaction}
        maxLength={200}
      />
      <TextArea label="Review" name="review" defaultValue={typed("review", props.review)} error={err?.review} rows={7} />

      <div className="grid gap-5 sm:grid-cols-2">
        <DateField label="Date started" name="startedAt" value={startedAt} onChange={setStartedAt} error={err?.startedAt} />
        <DateField label="Date finished" name="finishedAt" value={finishedAt} onChange={setFinishedAt} error={err?.finishedAt} />
      </div>

      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save journal
      </SubmitButton>
    </form>
  );
}

function DateField({
  label,
  name,
  value,
  onChange,
  error,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const id = `field-${name}`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        <span className="font-normal text-muted"> (optional)</span>
      </label>
      <input
        id={id}
        name={name}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-1.5 block w-full rounded-input border bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${
          error ? "border-danger" : "border-line hover:border-sage"
        }`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
