import type { Metadata } from "next";
import Link from "next/link";
import { LithiumImport } from "@/components/import/lithium-import";

export const metadata: Metadata = { title: "Import from Lithium" };
// Each batch may need a few Open Library lookups, so allow the actions a little longer.
export const maxDuration = 60;

export default function ImportPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/settings"
        className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-input pr-2 text-[15px] font-semibold text-sage-deeper hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        Settings
      </Link>
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-brown">Import</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Bring your Lithium library</h1>
        <p className="mt-3 max-w-prose text-muted">
          Add the books and highlights from Lithium. Your files are read on this device; only the books you choose to import are sent.
        </p>
      </div>
      <LithiumImport />
    </div>
  );
}
