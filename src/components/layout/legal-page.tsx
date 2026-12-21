import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { CONTACT_EMAIL, LEGAL_UPDATED } from "@/lib/site-info";

// Shared frame for the public Privacy and Terms pages: wordmark, a readable
// column of text, and links to the other pages at the bottom.
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
      <Link
        href="/"
        aria-label="Ur Book Be, home"
        className="text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brown"
      >
        <Logo className="h-9 w-auto" />
      </Link>
      <h1 className="mt-8 font-serif text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {LEGAL_UPDATED}</p>
      <p className="mt-6 text-lg leading-8">{intro}</p>
      <div className="mt-8 space-y-8 leading-7">{children}</div>
      {CONTACT_EMAIL ? (
        <p className="mt-10 text-sm">
          Questions? Write to{" "}
          <a className="text-brown underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      ) : null}
      <nav aria-label="Legal" className="mt-12 flex gap-6 border-t border-line pt-6 text-sm">
        <Link href="/privacy" className="inline-block py-1.5 text-brown underline underline-offset-4 hover:text-ink">
          Privacy
        </Link>
        <Link href="/terms" className="inline-block py-1.5 text-brown underline underline-offset-4 hover:text-ink">
          Terms
        </Link>
        <Link href="/" className="inline-block py-1.5 text-brown underline underline-offset-4 hover:text-ink">
          Home
        </Link>
      </nav>
    </main>
  );
}

/** A titled block of text inside a legal page. */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}
