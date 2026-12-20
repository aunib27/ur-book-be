import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <div className="w-full max-w-md">
        <h1 className="font-serif text-5xl font-semibold tracking-tight">
          Ur_book_Be
        </h1>
        <p className="mt-4 text-lg text-muted">
          A warm, private space for your reading life.
        </p>

        <ul className="mt-10 space-y-3 rounded-card border border-line bg-surface px-6 py-6 text-left shadow-soft">
          <li>
            <span className="font-serif text-brown">Track</span> what you are
            reading, have read, or want to read.
          </li>
          <li>
            <span className="font-serif text-brown">Reflect</span> with ratings,
            reviews and notes, just for you.
          </li>
        </ul>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/signup"
            className="rounded-input bg-sage px-6 py-3 font-semibold text-ink transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
          >
            Sign up
          </Link>
          <Link
            href="/login"
            className="rounded-input border border-line bg-surface px-6 py-3 font-medium text-ink transition-colors hover:border-sage"
          >
            Log in
          </Link>
        </div>
      </div>
    </main>
  );
}
