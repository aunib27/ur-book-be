"use client";

import { useState, useTransition } from "react";
import { setGenre } from "@/app/(app)/journal/tags";

// Saves as soon as a genre is picked (same pattern as the status selector).
export function GenreSelect({
  userBookId,
  genreId,
  genres,
}: {
  userBookId: string;
  genreId: number | null;
  genres: { id: number; name: string }[];
}) {
  const toValue = (id: number | null) => (id === null ? "" : String(id));
  const [value, setValue] = useState(toValue(genreId));
  const [seen, setSeen] = useState(genreId);
  if (seen !== genreId) {
    setSeen(genreId);
    setValue(toValue(genreId));
  }
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: string) {
    const previous = value;
    setValue(next);
    setMessage(null);
    startTransition(async () => {
      const result = await setGenre({ userBookId, genreId: next });
      if (result.ok) setMessage({ kind: "ok", text: next === "" ? "Genre cleared" : "Saved" });
      else {
        setValue(previous);
        setMessage({ kind: "error", text: result.message });
      }
    });
  }

  return (
    <div>
      <label htmlFor="genre-select" className="block text-sm font-medium text-ink">
        Genre<span className="font-normal text-muted"> (optional)</span>
      </label>
      <select
        id="genre-select"
        value={value}
        disabled={pending}
        onChange={(e) => change(e.target.value)}
        className="mt-1.5 block w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown disabled:opacity-70 sm:w-64 sm:max-w-full"
      >
        <option value="">No genre</option>
        {genres.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
      <p aria-live="polite" className={`mt-1.5 min-h-5 text-sm ${message?.kind === "error" ? "text-danger" : "text-muted"}`}>
        {pending ? "Saving…" : message?.text}
      </p>
    </div>
  );
}
