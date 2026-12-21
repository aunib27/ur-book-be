"use client";

import { useState, useTransition } from "react";
import { deleteTag } from "@/app/(app)/journal/tags";

type TagRow = { id: string; name: string; bookCount: number };

// Settings > Your tags: see every tag and delete the ones you don't want.
// Deleting a tag only removes the label; the books stay in your library.
export function TagManager({ tags }: { tags: TagRow[] }) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (tags.length === 0) {
    return <p className="text-sm text-muted">You haven&apos;t created any tags yet. Add one from a book&apos;s page.</p>;
  }

  return (
    <div>
      <ul className="divide-y divide-line">
        {tags.map((tag) => (
          <li key={tag.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <span className="font-medium">{tag.name}</span>
              <span className="ml-2 text-sm text-muted">
                {tag.bookCount} {tag.bookCount === 1 ? "book" : "books"}
              </span>
            </div>
            {confirmId === tag.id ? (
              <div role="group" aria-label={`Confirm deleting ${tag.name}`} className="flex items-center gap-4 text-sm">
                <span className="text-ink">Remove it from {tag.bookCount === 1 ? "1 book" : `${tag.bookCount} books`}?</span>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await deleteTag({ tagId: tag.id });
                      if (!result.ok) setError(result.message);
                      setConfirmId(null);
                    })
                  }
                  className="font-semibold text-danger underline underline-offset-4 disabled:opacity-70"
                >
                  {pending ? "Deleting…" : "Yes, delete"}
                </button>
                <button type="button" disabled={pending} onClick={() => setConfirmId(null)} className="underline underline-offset-4">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setConfirmId(tag.id);
                }}
                aria-label={`Delete tag ${tag.name}`}
                className="text-sm font-medium text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
              >
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
