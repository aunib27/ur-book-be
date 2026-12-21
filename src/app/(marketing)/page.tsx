import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { LogoWithTagline } from "@/components/ui/logo";

// Shown after account deletion (the action redirects to /?account=deleted).
async function DeletedNotice({ searchParams }: { searchParams: Promise<{ account?: string }> }) {
  const { account } = await searchParams;
  if (account !== "deleted") return null;
  return (
    <div className="mb-8 text-left">
      <Alert variant="success">Your account and all its data have been deleted.</Alert>
    </div>
  );
}

export default function LandingPage({ searchParams }: { searchParams: Promise<{ account?: string }> }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <div className="w-full max-w-md">
        <Suspense fallback={null}>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
        <h1 className="flex justify-center">
          <LogoWithTagline className="h-auto w-full max-w-sm" />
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

        <nav aria-label="Legal" className="mt-12 flex justify-center gap-6 text-sm">
          <Link href="/privacy" className="inline-block py-1.5 text-brown underline underline-offset-4 hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="inline-block py-1.5 text-brown underline underline-offset-4 hover:text-ink">
            Terms
          </Link>
        </nav>
      </div>
    </main>
  );
}
