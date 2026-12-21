"use client";

// Shown if something breaks while a signed-in page is loading. It sits inside
// the signed-in layout, so the header and navigation stay available.
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-serif text-3xl font-semibold">Something went wrong</h1>
      <p className="mt-3 text-muted">We couldn&apos;t load this page. Your data is safe. Please try again in a moment.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded-input bg-sage px-5 py-3 font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        Try again
      </button>
    </div>
  );
}
