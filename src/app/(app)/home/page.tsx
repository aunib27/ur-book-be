import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CurrentlyReadingCard } from "@/components/books/currently-reading-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboard } from "@/lib/books/dashboard";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

const buttonClass =
  "inline-block rounded-input bg-sage px-5 py-3 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

// The home dashboard (BLUEPRINT M8): what you are reading now, with a quick
// page update, and how many books you have finished this year.
async function Dashboard() {
  const { displayName, year, readThisYear, currentlyReading } = await getDashboard();

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-brown">Home</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">
            {displayName ? `Welcome, ${displayName}` : "Welcome"}
          </h1>
        </div>
        <Link href="/library/add" className={buttonClass}>
          Add a book
        </Link>
      </div>

      <section aria-labelledby="read-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="read-heading" className="text-sm font-medium text-muted">
          Books read in {year}
        </h2>
        <p className="mt-1 font-serif text-5xl font-semibold">{readThisYear}</p>
        {readThisYear === 0 && (
          <p className="mt-2 text-sm text-muted">
            Mark a book as Read and set the date you finished it, and it will be counted here.
          </p>
        )}
      </section>

      <section aria-labelledby="reading-heading" className="space-y-4">
        <h2 id="reading-heading" className="font-serif text-2xl font-semibold">
          Currently reading
        </h2>
        {currentlyReading.length === 0 ? (
          <div className="rounded-card border border-dashed border-line bg-surface px-6 py-10 text-center">
            <p className="font-serif text-xl font-semibold">Nothing in progress</p>
            <p className="mx-auto mt-2 max-w-md text-muted">
              Start a book from your library, or add a new one, and your progress will show up here.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/library/add" className={buttonClass}>
                Add a book
              </Link>
              <Link
                href="/library?status=want_to_read"
                className="rounded-input border border-line bg-surface px-5 py-3 text-base font-medium text-ink transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
              >
                Your Want to Read list
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {currentlyReading.map((item) => (
              <li key={item.id}>
                <CurrentlyReadingCard userBookId={item.id} currentPage={item.current_page} book={item.book} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-10">
      <div className="space-y-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-10 w-72 max-w-full" />
      </div>
      <Skeleton className="h-32 w-full" />
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-44 w-full" />
      </div>
    </div>
  );
}
