"use client";

import { useState, useTransition } from "react";
import { updateReadingStatus } from "@/app/(app)/library/actions";
import { READING_STATUSES, STATUS_LABELS, type ReadingStatus } from "@/lib/books/status";

// Saves as soon as a different status is picked; says so for screen readers too.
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
    <div>
      <label htmlFor="status-changer" className="block text-sm font-medium text-ink">
        Reading status
      </label>
      <select
        id="status-changer"
        value={value}
        disabled={pending}
        onChange={(e) => change(e.target.value as ReadingStatus)}
        className="mt-1.5 block w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown disabled:opacity-70 sm:w-64 sm:max-w-full"
      >
        {READING_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <p aria-live="polite" className={`mt-1.5 min-h-5 text-sm ${message?.kind === "error" ? "text-danger" : "text-muted"}`}>
        {pending ? "Saving…" : message?.text}
      </p>
    </div>
  );
}
