import Link from "next/link";
import type { CalendarDay } from "@/lib/stats/compute";
import { MONTH_NAMES, shiftMonth } from "@/lib/stats/compute";

const LEVEL_STYLES = ["bg-cream text-muted", "bg-sage/25 text-ink", "bg-sage/50 text-ink", "bg-sage/75 text-ink", "bg-sage text-ink"] as const;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// One month of reading activity: each day is shaded by the pages read that day.
// Server-rendered (no JavaScript needed). Every day has a text label, so the
// colour is never the only way to read the data.
export function ActivityCalendar({
  monthKey,
  currentMonthKey,
  calendar,
}: {
  monthKey: string;
  currentMonthKey: string;
  calendar: { weeks: (CalendarDay | null)[][]; totalPages: number; activeDays: number };
}) {
  const [year, month] = monthKey.split("-").map(Number);
  const title = `${MONTH_NAMES[month - 1]} ${year}`;
  const href = (key: string) => (key === currentMonthKey ? "/statistics" : `/statistics?month=${key}`);
  const next = shiftMonth(monthKey, 1);

  return (
    <div>
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        <Link
          href={href(shiftMonth(monthKey, -1))}
          scroll={false}
          className="whitespace-nowrap rounded-input border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          <span aria-hidden="true">← </span>Previous<span className="sr-only"> month</span>
        </Link>
        <h3 className="min-w-0 text-center font-serif text-base font-semibold sm:text-lg">{title}</h3>
        {next <= currentMonthKey ? (
          <Link
            href={href(next)}
            scroll={false}
            className="whitespace-nowrap rounded-input border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
          >
            Next<span className="sr-only"> month</span>
            <span aria-hidden="true"> →</span>
          </Link>
        ) : (
          <span className="invisible rounded-input px-3 py-1.5 text-sm" aria-hidden="true">
            Next →
          </span>
        )}
      </div>

      <table className="mt-4 w-full table-fixed border-separate border-spacing-1">
        <caption className="sr-only">Pages read each day in {title}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" className="pb-1 text-xs font-medium text-muted">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calendar.weeks.map((week, i) => (
            <tr key={i}>
              {week.map((day, j) => (
                <td key={j} className="p-0">
                  {day ? (
                    <div
                      title={`${day.day} ${MONTH_NAMES[month - 1]}: ${day.pages} ${day.pages === 1 ? "page" : "pages"}`}
                      className={`flex aspect-square flex-col items-center justify-center rounded-md border border-line text-xs ${LEVEL_STYLES[day.level]}`}
                    >
                      <span>{day.day}</span>
                      <span className="sr-only">
                        : {day.pages} {day.pages === 1 ? "page" : "pages"} read
                      </span>
                    </div>
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-3 text-sm text-muted">
        {calendar.activeDays === 0
          ? "No reading logged this month. Update your page on a book to fill in the calendar."
          : `${calendar.totalPages} ${calendar.totalPages === 1 ? "page" : "pages"} on ${calendar.activeDays} ${calendar.activeDays === 1 ? "day" : "days"}.`}
      </p>
    </div>
  );
}
