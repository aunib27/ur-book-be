import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CurrentlyReadingCard } from "@/components/books/currently-reading-card";
import { GoalRing } from "@/components/home/goal-ring";
import { RecentFinished } from "@/components/home/recent-finished";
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

const secondaryLink =
  "inline-flex min-h-11 items-center rounded-input border border-line bg-surface px-5 py-2.5 text-base font-medium text-ink transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";
const textLink =
  "inline-flex min-h-11 items-center text-sm font-semibold text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";
const sectionLink =
  "inline-flex min-h-11 items-center text-sm font-semibold text-brown hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

function greetingFor(hour: number) {
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

// The home dashboard (BLUEPRINT M8): welcome, the yearly goal, what you are
// reading now with a quick page update, and the books you finished lately.
async function Dashboard() {
  const { displayName, hour, totalBooks, year, readThisYear, goal, recentlyFinished, currentlyReading } = await getDashboard();
  const firstName = displayName?.trim().split(/\s+/)[0] ?? "";
  // "Welcome back" only once there is a book in the library, whatever its status.
  const hasBooks = totalBooks > 0;
  const welcome = hasBooks ? "Welcome back" : "Welcome";

  return (
    <div className="space-y-8 md:space-y-10">
      <div>
        <p className="text-sm text-muted">{greetingFor(hour)}</p>
        <h1 className="mt-1 font-serif text-[32px] leading-[1.1] font-semibold tracking-tight wrap-anywhere md:text-[40px]">
          {firstName ? `${welcome}, ${firstName}` : welcome}
        </h1>
        {/* From 768px the sidebar and rail have their own "Add a book". */}
        <Link
          href="/library/add"
          className="mt-5 flex h-13 items-center justify-center gap-2 rounded-full bg-sage text-[17px] font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown md:hidden"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add a book
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section
          aria-label={`Reading goal ${year}`}
          className="flex items-center gap-4 rounded-card border border-line bg-surface p-5 shadow-soft md:gap-5"
        >
          {goal ? (
            <>
              <GoalRing percent={goal.percent} label={`${year} goal progress`} className="size-21 md:size-24" />
              <div className="min-w-0">
                <p className="text-sm text-muted">{year} reading goal</p>
                <p className="font-serif text-2xl leading-tight font-semibold md:text-[28px]">
                  {goal.read} of {goal.goal} {goal.goal === 1 ? "book" : "books"}
                </p>
                <p className="text-sm text-muted">{goal.remaining === 0 ? "Goal reached!" : `${goal.remaining} to go`}</p>
                <Link href="/settings" className={textLink}>
                  Edit goal
                </Link>
              </div>
            </>
          ) : (
            <div className="min-w-0">
              <p className="text-sm text-muted">Books read in {year}</p>
              <p className="font-serif text-4xl leading-tight font-semibold">{readThisYear}</p>
              <p className="text-sm text-muted">
                <Link href="/settings" className="font-medium text-brown underline underline-offset-4 hover:text-ink">
                  Set a yearly reading goal
                </Link>{" "}
                to follow your progress.
              </p>
            </div>
          )}
        </section>
        {readThisYear === 0 && (
          <p className="text-sm text-muted md:col-span-2 md:-mt-2">
            Mark a book as Read and set the date you finished it, and it will be counted here.
          </p>
        )}
      </div>

      <section aria-labelledby="reading-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="reading-heading" className="font-serif text-[22px] font-semibold md:text-[26px]">
            Currently reading
          </h2>
          {currentlyReading.length > 0 && (
            <Link href="/library?status=currently_reading" className={sectionLink}>
              See all
            </Link>
          )}
        </div>
        {currentlyReading.length === 0 ? (
          <div className="rounded-card border border-dashed border-line bg-surface px-6 py-10 text-center">
            <p className="font-serif text-xl font-semibold">Nothing in progress</p>
            <p className="mx-auto mt-2 max-w-md text-muted">
              Start a book from your library, or add a new one, and your progress will show up here.
            </p>
            <div className="mt-5 flex justify-center">
              <Link href="/library?status=want_to_read" className={secondaryLink}>
                Your Want to Read list
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 md:gap-5">
            {currentlyReading.map((item) => (
              <li key={item.id} className="min-w-0">
                <CurrentlyReadingCard userBookId={item.id} currentPage={item.current_page} book={item.book} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {hasBooks && (
        <section aria-labelledby="recent-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="recent-heading" className="font-serif text-[22px] font-semibold md:text-[26px]">
              Recently finished
            </h2>
            <Link href="/bookshelf" className={sectionLink}>
              Bookshelf
            </Link>
          </div>
          {recentlyFinished.length > 0 ? (
            <RecentFinished items={recentlyFinished} />
          ) : (
            <div className="rounded-card border border-dashed border-line bg-surface px-6 py-8 text-center">
              <p className="font-serif text-lg font-semibold">Nothing finished yet</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                Mark a book as Read and set the date you finished it, and its cover will show up here.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-8 md:space-y-10">
      <div className="space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-13 w-full md:hidden" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Skeleton className="h-32 w-full" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-4 md:grid-cols-2 md:gap-5">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="hidden h-52 w-full md:block" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-3 gap-3.5 sm:grid-cols-5 lg:grid-cols-6">
          <Skeleton className="aspect-[2/3] w-full" />
          <Skeleton className="aspect-[2/3] w-full" />
          <Skeleton className="aspect-[2/3] w-full" />
        </div>
      </div>
    </div>
  );
}
