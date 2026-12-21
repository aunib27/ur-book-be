"use client";

import { useState, useTransition } from "react";
import { fillMissingGenres, type FillGenresResult } from "@/app/(app)/settings/genre-actions";
import { Alert } from "@/components/ui/alert";

// Settings > Genres: fills in genres for books added before genres were automatic.
export function FillGenres({ missing }: { missing: number }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<FillGenresResult | null>(null);

  return (
    <div className="space-y-3">
      <p className="text-sm">
        {missing === 0
          ? "All your Open Library books already have a genre or none could be found."
          : `${missing} of your Open Library ${missing === 1 ? "book has" : "books have"} no genre yet.`}
      </p>
      {missing > 0 && (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(async () => setResult(await fillMissingGenres()))}
          className="rounded-input border border-line px-4 py-2 text-sm font-semibold hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Checking Open Library…" : "Fill in missing genres"}
        </button>
      )}
      <div aria-live="polite">
        {result?.ok === false && <Alert variant="error">{result.message}</Alert>}
        {result?.ok && (
          <Alert variant="success">
            {result.filled === 0
              ? `Checked ${result.checked} ${result.checked === 1 ? "book" : "books"}; Open Library didn't give enough information to choose a genre.`
              : `Filled in ${result.filled} ${result.filled === 1 ? "genre" : "genres"}.`}
            {result.remaining > 0 && result.filled > 0 ? " Press again to continue." : ""}
          </Alert>
        )}
      </div>
    </div>
  );
}
