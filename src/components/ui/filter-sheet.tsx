"use client";

import { useId, useRef } from "react";
import Link from "next/link";

type FilterSheetProps = {
  /** Visible text on the button that opens the sheet. */
  buttonLabel: string;
  /** Where the GET form submits, e.g. "/library". */
  action: string;
  /** Current values kept as hidden fields (empty ones are skipped). */
  hidden: Record<string, string | null | undefined>;
  /** How many settings inside the sheet differ from the default (shown on the button). */
  activeCount: number;
  /** Where "Reset" goes: the same page without the sheet's settings. */
  resetHref: string;
  /** Stretch the button to the full width of its row. */
  wide?: boolean;
  /** The fields (labelled selects). */
  children: React.ReactNode;
};

// A button and its "Filters" sheet. A native modal <dialog>, so Esc closes it,
// focus stays inside while it is open and returns to the button when it
// closes. It is a bottom sheet on phones and a centred dialog from 768px. The
// form inside is a plain GET form, so the filters live in the URL.
export function FilterSheet({ buttonLabel, action, hidden, activeCount, resetHref, wide = false, children }: FilterSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        aria-label={activeCount > 0 ? `${buttonLabel}, ${activeCount} active` : buttonLabel}
        className={`flex min-h-11 items-center justify-center gap-2 rounded-input border border-line bg-surface px-4 text-[15px] font-semibold text-ink shadow-sm transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown ${wide ? "w-full" : ""}`}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        <span aria-hidden={activeCount > 0 ? true : undefined}>{buttonLabel}</span>
        {activeCount > 0 && (
          <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-sage-deep text-xs font-semibold text-white">
            {activeCount}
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
        <form action={action} method="get" className="space-y-5 p-5 md:p-6">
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

          {Object.entries(hidden).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}

          {children}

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
