import Link from "next/link";

// Shown for any address that doesn't exist, and when a page calls notFound()
// (for example a book that isn't in your library). Inside the root layout, so
// it keeps the cream background and fonts.
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <p className="text-sm font-medium uppercase tracking-wide text-brown">404</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-muted">
        The address may be mistyped, or the book may have been removed from your library.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/home"
          className="rounded-input bg-sage px-5 py-3 font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          Go home
        </Link>
        <Link
          href="/library"
          className="rounded-input border border-line bg-surface px-5 py-3 font-medium text-ink transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          Your library
        </Link>
      </div>
    </main>
  );
}
