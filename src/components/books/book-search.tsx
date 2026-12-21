"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { addOpenLibraryBook } from "@/app/(app)/library/actions";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { READING_STATUSES, STATUS_LABELS, type ReadingStatus } from "@/lib/books/status";
import type { SearchResult } from "@/lib/openlibrary/types";
import { BookCover } from "./book-cover";

type Result = SearchResult & { libraryStatus: ReadingStatus | null };

type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; results: Result[] };

const DEBOUNCE_MS = 400;

export function BookSearch() {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  function onChange(value: string) {
    setQuery(value);
    setState(value.trim().length < 2 ? { kind: "idle" } : { kind: "loading" });
  }

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    // Set by the cleanup when the user types again, so a slow answer to an
    // older search can't overwrite newer results.
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/books/search?q=${encodeURIComponent(trimmed)}`);
        const body = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok) {
          setState({ kind: "error", message: body?.error ?? "Search failed. Please try again." });
        } else {
          setState({ kind: "done", results: body.results as Result[] });
        }
      } catch {
        if (!cancelled) setState({ kind: "error", message: "Couldn't reach the server. Check your connection." });
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="book-search" className="block text-sm font-medium text-ink">
          Title, author or ISBN
        </label>
        <input
          id="book-search"
          type="search"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          maxLength={200}
          autoComplete="off"
          placeholder="e.g. The Hobbit, Tolkien, or 9780547928227"
          className="mt-1.5 w-full rounded-input border border-line bg-surface px-3.5 py-3 text-base text-ink placeholder:text-muted/70 focus-visible:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sage"
        />
      </div>

      <div aria-live="polite">
        {state.kind === "idle" && (
          <p className="text-muted">Search Open Library to find a book and add it to your library.</p>
        )}
        {state.kind === "loading" && <ResultsSkeleton />}
        {state.kind === "error" && <Alert variant="error">{state.message}</Alert>}
        {state.kind === "done" && state.results.length === 0 && (
          <p className="text-muted">No books found for “{query.trim()}”. Check the spelling, or try the author or an ISBN.</p>
        )}
        {state.kind === "done" && state.results.length > 0 && (
          <ul className="space-y-4">
            {state.results.map((result) => (
              <ResultCard key={result.key} result={result} />
            ))}
          </ul>
        )}
      </div>

      <p className="border-t border-line pt-5 text-sm text-muted">
        Can&apos;t find it?{" "}
        <Link
          href={query.trim() ? `/library/add/manual?title=${encodeURIComponent(query.trim().slice(0, 500))}` : "/library/add/manual"}
          className="font-medium text-brown underline underline-offset-4 hover:text-ink"
        >
          Add it by hand
        </Link>
        .
      </p>
    </div>
  );
}

function ResultCard({ result }: { result: Result }) {
  const [status, setStatus] = useState<ReadingStatus>("want_to_read");
  const [added, setAdded] = useState<ReadingStatus | null>(result.libraryStatus);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const author = result.authors.join(", ");
  const details = [result.firstPublishYear, result.pageCount ? `${result.pageCount} pages` : null]
    .filter(Boolean)
    .join(" · ");

  function add() {
    setMessage(null);
    startTransition(async () => {
      const outcome = await addOpenLibraryBook({ key: result.key, status });
      if (outcome.ok) setAdded(outcome.status);
      else if (outcome.alreadyAdded) setAdded(status);
      else setMessage(outcome.message);
    });
  }

  return (
    <li className="flex gap-4 rounded-card border border-line bg-surface p-4 shadow-soft">
      <BookCover title={result.title} author={author} coverUrl={result.coverUrl} className="w-20 shrink-0 sm:w-24" />
      <div className="min-w-0 flex-1">
        <h2 className="font-serif text-lg font-semibold leading-snug wrap-anywhere">{result.title}</h2>
        {author && <p className="mt-0.5 text-sm text-ink wrap-anywhere">{author}</p>}
        {details && <p className="mt-0.5 text-sm text-muted">{details}</p>}

        <div className="mt-3">
          {added ? (
            <p className="text-sm font-medium text-ink">
              <span aria-hidden="true">✓ </span>In your library · {STATUS_LABELS[added]}
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor={`status-${result.key}`} className="sr-only">
                  Reading status for {result.title}
                </label>
                <select
                  id={`status-${result.key}`}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ReadingStatus)}
                  disabled={pending}
                  className="rounded-input border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sage"
                >
                  {READING_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={add}
                disabled={pending}
                aria-label={`Add ${result.title} to your library`}
                className="rounded-input bg-sage px-4 py-2 text-sm font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown disabled:cursor-not-allowed disabled:opacity-70"
              >
                {pending ? "Adding…" : "Add to library"}
              </button>
            </div>
          )}
          {message && (
            <div className="mt-3">
              <Alert variant="error">{message}</Alert>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status" aria-label="Searching" className="space-y-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-4 rounded-card border border-line bg-surface p-4">
          <Skeleton className="aspect-[2/3] w-20 shrink-0 sm:w-24" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-9 w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}
