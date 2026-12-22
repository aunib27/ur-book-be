"use client";

import { useId, useRef } from "react";
import Link from "next/link";
import { LIBRARY_SORTS, SORT_LABELS, type LibraryFilters } from "@/lib/books/library-filters";

type FiltersSheetProps = {
  filters: LibraryFilters;
  tags: { id: string; name: string }[];
  /** Where "Reset" goes: the same page without tag and sort. */
  resetHref: string;
};

const fieldClass =
  "mt-1.5 block min-h-11 w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown";

// The "Filters" button and its sheet: tag and sort. A native modal <dialog>, so
// Esc closes it, focus stays inside while it is open and returns to the button
// when it closes. It is a bottom sheet on phones and a centred dialog from 768px.
export function FiltersSheet({ filters, tags, resetHref }: FiltersSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Status and search are visible on the page already, so only these count.
  const active = (filters.tag ? 1 : 0) + (filters.sort !== "added" ? 1 : 0);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        aria-label={active > 0 ? `Filters, ${active} active` : "Filters"}
        className="flex min-h-11 items-center gap-2 rounded-input border border-line bg-surface px-4 text-[15px] font-semibold text-ink shadow-sm transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        <span aria-hidden={active > 0 ? true : undefined}>Filters</span>
        {active > 0 && (
          <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-sage-deep text-xs font-semibold text-white">
            {active}
          </span>
        )}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        // A click on the backdrop lands on the dialog element itself.
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        className="m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-[20px] border border-line bg-surface p-0 text-ink shadow-soft backdrop:bg-ink/40 md:m-auto md:max-w-md md:rounded-card"
      >
        <form action="/library" method="get" className="space-y-5 p-5 md:p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 id={titleId} className="font-serif text-2xl font-semibold">
              Filters
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close filters"
              className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          {filters.q && <input type="hidden" name="q" value={filters.q} />}

          {tags.length > 0 && (
            <div>
              <label htmlFor="library-tag" className="block text-sm font-medium text-ink">
                Tag
              </label>
              <select id="library-tag" name="tag" defaultValue={filters.tag ?? ""} className={fieldClass}>
                <option value="">All tags</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="library-sort" className="block text-sm font-medium text-ink">
              Sort by
            </label>
            <select id="library-sort" name="sort" defaultValue={filters.sort} className={fieldClass}>
              {LIBRARY_SORTS.map((s) => (
                <option key={s} value={s}>
                  {SORT_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="min-h-11 rounded-input bg-sage px-5 py-2.5 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
            >
              Show results
            </button>
            <Link
              href={resetHref}
              className="inline-flex min-h-11 items-center rounded-input px-3 text-base font-medium text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
            >
              Reset
            </Link>
          </div>
        </form>
      </dialog>
    </>
  );
}
