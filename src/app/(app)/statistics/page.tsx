import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityCalendar } from "@/components/stats/activity-calendar";
import { BarChart } from "@/components/stats/bar-chart";
import { GoalBar } from "@/components/stats/goal-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { MONTH_NAMES } from "@/lib/stats/compute";
import { getStatistics } from "@/lib/stats/data";
import { parseStatsParams } from "@/lib/validation/stats";

export const metadata: Metadata = { title: "Statistics" };

export default function StatisticsPage({ searchParams }: PageProps<"/statistics">) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-brown">Statistics</p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold tracking-tight">Your reading in numbers</h1>
      </div>
      <Suspense fallback={<StatsSkeleton />}>
        <StatsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const card = "min-w-0 rounded-card border border-line bg-surface p-5 shadow-soft md:p-6";
const navLink =
  "inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-semibold hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

async function StatsContent({ searchParams }: { searchParams: PageProps<"/statistics">["searchParams"] }) {
  const params = parseStatsParams(await searchParams);
  const s = await getStatistics(params.year, params.month);
  const { summary } = s;

  if (summary.totalBooks === 0) {
    return (
      <div className="rounded-card border border-dashed border-line bg-surface px-6 py-12 text-center">
        <h2 className="font-serif text-2xl font-semibold">No statistics yet</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">
          Mark a book as Read and your numbers will appear here: books per month and year, pages and more.
        </p>
        <Link href="/library" className="mt-4 inline-flex min-h-11 items-center font-medium text-brown underline underline-offset-4 hover:text-ink">
          Go to your library
        </Link>
      </div>
    );
  }

  const yearTotal = s.perMonth.reduce((a, b) => a + b, 0);
  const yearHref = (y: number) => (y === s.currentYear ? "/statistics" : `/statistics?year=${y}`);
  // Keep the calendar month when switching years, and the other way round.
  const withMonth = (href: string) => (params.month ? `${href}${href.includes("?") ? "&" : "?"}month=${params.month}` : href);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
      <section aria-label="Totals" className="grid grid-cols-2 gap-4 md:col-span-2 lg:grid-cols-3">
        <Stat label="Books read" value={String(summary.totalBooks)} note="all time" />
        <Stat
          label="Pages read"
          value={summary.totalPages.toLocaleString("en-GB")}
          note={`based on ${summary.booksWithPages} of ${summary.totalBooks} ${summary.totalBooks === 1 ? "book" : "books"} with page counts`}
        />
        <Stat
          className="col-span-2 lg:col-span-1"
          label="Longest book"
          value={summary.longest ? `${summary.longest.pages.toLocaleString("en-GB")} pages` : "–"}
          note={summary.longest?.title ?? "no page counts yet"}
        />
      </section>

      {s.goal ? (
        <section aria-labelledby="goal-heading" className={`${card} md:col-span-2`}>
          <h2 id="goal-heading" className="font-serif text-xl font-semibold">
            {s.currentYear} reading goal
          </h2>
          <p className="mt-2 text-lg">
            <span className="font-semibold">{s.goal.read}</span> of {s.goal.goal} {s.goal.goal === 1 ? "book" : "books"}
          </p>
          <GoalBar percent={s.goal.percent} />
          <p className="mt-2 text-sm text-muted">
            {s.goal.remaining === 0
              ? "Goal reached. Well done!"
              : `${s.goal.remaining} to go. ${paceText(s.goal.paceDifference)}`}
          </p>
        </section>
      ) : (
        <section className={`${card} md:col-span-2`}>
          <h2 className="font-serif text-xl font-semibold">{s.currentYear} reading goal</h2>
          <p className="mt-2 text-sm text-muted">
            Set how many books you want to read this year and follow your progress here.{" "}
            <Link href="/settings" className="font-medium text-brown underline underline-offset-4 hover:text-ink">
              Set a goal in Settings
            </Link>
          </p>
        </section>
      )}

      <section aria-labelledby="months-heading" className={`${card} md:col-span-2`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="months-heading" className="font-serif text-xl font-semibold">
            Books per month, {s.year}
          </h2>
          <div className="flex items-center gap-2">
            {s.year > s.firstYear ? (
              <Link href={withMonth(yearHref(s.year - 1))} scroll={false} className={navLink}>
                <span aria-hidden="true">← </span>
                {s.year - 1}
              </Link>
            ) : null}
            {s.year < s.currentYear ? (
              <Link href={withMonth(yearHref(s.year + 1))} scroll={false} className={navLink}>
                {s.year + 1}
                <span aria-hidden="true"> →</span>
              </Link>
            ) : null}
          </div>
        </div>
        <p className="mt-1 text-sm text-muted">
          {yearTotal} {yearTotal === 1 ? "book" : "books"} finished in {s.year}.
        </p>
        <div className="mt-4">
          <BarChart
            data={s.perMonth.map((value, i) => ({ label: MONTH_NAMES[i].slice(0, 3), value }))}
            caption={`Books finished per month in ${s.year}`}
            unit="book"
          />
        </div>
      </section>

      <section aria-labelledby="years-heading" className={card}>
        <h2 id="years-heading" className="font-serif text-xl font-semibold">
          Books per year
        </h2>
        <div className="mt-4">
          <BarChart
            data={s.perYear.map((y) => ({ label: String(y.year), value: y.count }))}
            caption="Books finished per year"
            unit="book"
          />
        </div>
      </section>

      <section aria-labelledby="genres-heading" className={card}>
        <h2 id="genres-heading" className="font-serif text-xl font-semibold">
          Top genres
        </h2>
        {s.genres.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Choose a genre on your finished books and your favourites will show up here.</p>
        ) : (
          <div className="mt-4">
            <BarChart
              data={s.genres.map((g) => ({ label: g.name, value: g.count }))}
              caption="Books read per genre"
              unit="book"
              horizontal
              height={Math.max(160, s.genres.length * 44)}
            />
          </div>
        )}
      </section>

      <section aria-labelledby="calendar-heading" className={`${card} md:col-span-2`}>
        <h2 id="calendar-heading" className="mb-4 font-serif text-xl font-semibold">
          Reading activity
        </h2>
        <ActivityCalendar monthKey={s.monthKey} currentMonthKey={s.today.slice(0, 7)} calendar={s.calendar} />
      </section>
    </div>
  );
}

function paceText(diff: number): string {
  if (diff === 0) return "You're right on pace.";
  const n = Math.abs(diff);
  return `You're ${n} ${n === 1 ? "book" : "books"} ${diff > 0 ? "ahead of" : "behind"} an even pace.`;
}

function Stat({ label, value, note, className = "" }: { label: string; value: string; note: string; className?: string }) {
  return (
    <div className={`min-w-0 rounded-card border border-line bg-surface p-4 shadow-soft md:p-5 ${className}`}>
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold leading-tight wrap-anywhere">{value}</p>
      <p className="mt-1 text-[13px] leading-snug text-muted wrap-anywhere">{note}</p>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div role="status" aria-label="Loading statistics" className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
      <div className="grid grid-cols-2 gap-4 md:col-span-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className={`h-28 w-full ${i === 2 ? "col-span-2 lg:col-span-1" : ""}`} />
        ))}
      </div>
      <Skeleton className="h-72 w-full md:col-span-2" />
      <Skeleton className="h-72 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
