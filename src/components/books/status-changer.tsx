"use client";

import { useState, useTransition } from "react";
import { updateReadingStatus } from "@/app/(app)/library/actions";
import { READING_STATUSES, STATUS_LABELS, type ReadingStatus } from "@/lib/books/status";

// Four buttons (a 2 x 2 grid); the current status is pressed. Saves as soon as
// a different status is picked, and says so for screen readers too.
export function StatusChanger({ userBookId, status }: { userBookId: string; status: ReadingStatus }) {
  const [value, setValue] = useState(status);
  // Follow the saved status when it changes elsewhere (e.g. a progress update
  // moves the book to Currently Reading). Comparing props during render is
  // React's recommended alternative to an effect for this.
  const [seen, setSeen] = useState(status);
  if (seen !== status) {
    setSeen(status);
    setValue(status);
  }
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: ReadingStatus) {
    const previous = value;
    setValue(next);
    setMessage(null);
    startTransition(async () => {
      const result = await updateReadingStatus({ userBookId, status: next });
      if (result.ok) {
        setMessage({ kind: "ok", text: `Saved: ${STATUS_LABELS[result.status]}` });
      } else {
        setValue(previous);
        setMessage({ kind: "error", text: result.message });
      }
    });
  }

  return (
    <fieldset>
      <legend className="text-sm font-semibold text-muted">Reading status</legend>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {READING_STATUSES.map((s) => {
          const selected = value === s;
          return (
            <button
              key={s}
              type="button"
              value={s}
              aria-pressed={selected}
              disabled={pending}
              onClick={() => {
                if (!selected) change(s);
              }}
              className={`flex min-h-12 items-center justify-center rounded-card border px-2 text-center text-[15px] leading-tight font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-wait ${
                selected ? "border-sage-deep bg-sage-deep text-white" : "border-line bg-surface text-ink hover:border-sage"
              }`}
            >
              {STATUS_LABELS[s]}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className={`mt-1.5 min-h-5 text-sm ${message?.kind === "error" ? "text-danger" : "text-muted"}`}>
        {pending ? "Saving…" : message?.text}
      </p>
    </fieldset>
  );
}
