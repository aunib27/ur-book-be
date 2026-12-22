"use client";

import { useState, useTransition } from "react";
import { removeFromLibrary } from "@/app/(app)/library/actions";

// Two steps so a book (and its journal) is never removed by one stray tap.
export function RemoveBookButton({ userBookId, title }: { userBookId: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const base =
    "min-h-11 rounded-input border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:opacity-70";

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={`${base} border-line bg-surface text-danger hover:border-danger`}>
        Remove from library
      </button>
    );
  }

  return (
    <div role="group" aria-label="Confirm removal" className="rounded-card border border-danger/30 bg-danger-soft p-4">
      <p className="text-sm text-ink">
        Remove <span className="font-semibold">{title}</span> from your library? Your notes, progress and quotes for it will
        be deleted too. This can&apos;t be undone.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await removeFromLibrary({ userBookId });
              // Success redirects to /library, so we only get here on failure.
              if (result && !result.ok) setError(result.message);
            })
          }
          className={`${base} border-danger bg-danger text-white hover:bg-danger/90`}
        >
          {pending ? "Removing…" : "Yes, remove it"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setConfirming(false);
            setError(null);
          }}
          className={`${base} border-line bg-surface text-ink hover:border-sage`}
        >
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
