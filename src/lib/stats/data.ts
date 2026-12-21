import "server-only";
import { cache } from "react";
import { getProfile, requireUser } from "@/lib/auth/user";
import { getGenres } from "@/lib/books/extras";
import { effectivePageCount } from "@/lib/books/page-count";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/utils/dates";
import {
  activityCalendar,
  booksPerMonth,
  booksPerYear,
  daysInMonth,
  goalProgress,
  summarize,
  topGenres,
  type StatBook,
} from "./compute";

/**
 * Everything the Statistics page shows (BLUEPRINT M11). Plain queries over the
 * user's own rows (RLS), then the pure functions in compute.ts do the maths.
 * "Today" is the user's local date (profile timezone).
 */
export const getStatistics = cache(async (requestedYear: number | null, requestedMonth: string | null) => {
  const user = await requireUser();
  const profile = await getProfile();
  const supabase = await createClient();

  const today = todayIn(profile?.timezone);
  const currentYear = Number(today.slice(0, 4));
  const year = requestedYear ?? currentYear;
  const monthKey = requestedMonth ?? today.slice(0, 7);
  const [calYear, calMonth] = monthKey.split("-").map(Number);
  const monthStart = `${monthKey}-01`;
  // The real last day: Postgres rejects dates like 2026-11-31.
  const monthEnd = `${monthKey}-${String(daysInMonth(calYear, calMonth)).padStart(2, "0")}`;

  const [booksResult, logsResult, genres] = await Promise.all([
    supabase
      .from("user_books")
      .select("finished_at, rating, genre_id, page_count_override, book:books(title, page_count)")
      .eq("user_id", user.id)
      .eq("status", "read")
      .limit(5000),
    supabase
      .from("reading_logs")
      .select("logged_on, pages_read")
      .eq("user_id", user.id)
      .gte("logged_on", monthStart)
      .lte("logged_on", monthEnd)
      .limit(5000),
    getGenres(),
  ]);
  if (booksResult.error) throw new Error(`Could not load statistics: ${booksResult.error.message}`);
  if (logsResult.error) throw new Error(`Could not load statistics: ${logsResult.error.message}`);

  const books: StatBook[] = (booksResult.data ?? []).flatMap((row) =>
    row.book ? [{ ...row, book: { ...row.book, page_count: effectivePageCount(row.page_count_override, row.book.page_count) } }] : [],
  );
  const perYear = booksPerYear(books);
  const goal = profile?.yearly_reading_goal ?? null;
  const readThisYear = booksPerMonth(books, currentYear).reduce((a, b) => a + b, 0);

  return {
    today,
    currentYear,
    year,
    monthKey,
    summary: summarize(books),
    perMonth: booksPerMonth(books, year),
    perYear,
    genres: topGenres(books, genres, 6),
    goal: goal ? goalProgress(readThisYear, goal, today) : null,
    calendar: activityCalendar(logsResult.data ?? [], calYear, calMonth),
    firstYear: perYear[0]?.year ?? currentYear,
  };
});
