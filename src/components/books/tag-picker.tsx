"use client";

import { useId, useState, useTransition } from "react";
import { addTagToBook, removeTagFromBook } from "@/app/(app)/journal/tags";

type Tag = { id: string; name: string };

// A book's personal tags: chips with a remove button, plus a box to add one.
// Typing suggests the user's existing tags; a new name creates a new tag.
export function TagPicker({ userBookId, tags, suggestions }: { userBookId: string; tags: Tag[]; suggestions: string[] }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const listId = useId();
  const have = new Set(tags.map((t) => t.name.toLowerCase()));

  function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await addTagToBook({ userBookId, name });
      if (result.ok) setName("");
      else setError(result.message);
    });
  }

  function remove(tag: Tag) {
    setError(null);
    startTransition(async () => {
      const result = await removeTagFromBook({ userBookId, tagId: tag.id });
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <div>
      <h2 className="font-serif text-xl font-semibold">Tags</h2>
      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-2 gap-y-3">
          {tags.map((tag) => (
            <li key={tag.id} className="flex min-w-0 max-w-full items-center gap-1 rounded-full border border-sage/40 bg-sage-soft py-0.5 pr-1 pl-3 text-sm">
              <span className="min-w-0 wrap-anywhere">{tag.name}</span>
              <button
                type="button"
                onClick={() => remove(tag)}
                disabled={pending}
                aria-label={`Remove tag ${tag.name}`}
                className="relative flex size-6 items-center justify-center rounded-full text-muted after:absolute after:-inset-2.5 after:content-[''] hover:bg-sage/30 hover:text-ink focus-visible:outline-2 focus-visible:outline-brown disabled:opacity-60"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="mt-3 flex gap-2">
        <div className="flex-1 sm:max-w-xs">
          <label htmlFor={`${listId}-input`} className="sr-only">
            Add a tag
          </label>
          <input
            id={`${listId}-input`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            list={listId}
            maxLength={40}
            autoComplete="off"
            placeholder="Add a tag, e.g. favourites"
            className="block min-h-11 w-full rounded-input border border-line bg-surface px-3.5 py-2 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown"
          />
          <datalist id={listId}>
            {suggestions.filter((s) => !have.has(s.toLowerCase())).map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <button
          type="submit"
          disabled={pending || name.trim() === ""}
          className="min-h-11 rounded-input border border-line bg-surface px-4 py-2 text-sm font-medium text-ink shadow-sm transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-60"
        >
          Add
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
