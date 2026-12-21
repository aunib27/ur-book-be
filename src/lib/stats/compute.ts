// Pure functions that turn the user's data into statistics (BLUEPRINT M11).
// No database, no dates from the clock: "today" is always passed in (already
// in the user's timezone), so every number can be checked by hand in a test.
//
// Definitions (BLUEPRINT 10.6, fixed):
//  - "Books read in year X" = status read AND finished_at in X. DNF is not counted.
//  - Pages read = sum of page_count of read books (books without a page count
//    are skipped, and the page says how many books that is based on).

export type StatBook = {
  finished_at: string | null; // "YYYY-MM-DD" in the user's own calendar
  rating: number | null;
  genre_id: number | null;
  book: { title: string; page_count: number | null };
};

const yearOf = (b: Pick<StatBook, "finished_at">) => (b.finished_at ? Number(b.finished_at.slice(0, 4)) : null);

export type Summary = {
  totalBooks: number;
  totalPages: number;
  /** How many of the books have a page count (what totalPages is based on). */
  booksWithPages: number;
  averageRating: number | null;
  ratedBooks: number;
  longest: { title: string; pages: number } | null;
};

/** All-time numbers over a user's read books. */
export function summarize(books: StatBook[]): Summary {
  const withPages = books.filter((b) => b.book.page_count);
  const rated = books.filter((b) => b.rating !== null);
  const longest = withPages.reduce<StatBook | null>((best, b) => (!best || b.book.page_count! > best.book.page_count! ? b : best), null);
  return {
    totalBooks: books.length,
    totalPages: withPages.reduce((sum, b) => sum + b.book.page_count!, 0),
    booksWithPages: withPages.length,
    averageRating: rated.length ? Math.round((rated.reduce((s, b) => s + b.rating!, 0) / rated.length) * 10) / 10 : null,
    ratedBooks: rated.length,
    longest: longest ? { title: longest.book.title, pages: longest.book.page_count! } : null,
  };
}

/** Books finished in each month of `year` (index 0 = January). Undated books can't be placed and are skipped. */
export function booksPerMonth(books: StatBook[], year: number): number[] {
  const months = Array<number>(12).fill(0);
  for (const b of books) {
    if (b.finished_at && yearOf(b) === year) months[Number(b.finished_at.slice(5, 7)) - 1] += 1;
  }
  return months;
}

/** Books per year from the first to the last year with a finish date, with 0 for gaps. */
export function booksPerYear(books: StatBook[]): { year: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const b of books) {
    const y = yearOf(b);
    if (y !== null) counts.set(y, (counts.get(y) ?? 0) + 1);
  }
  if (counts.size === 0) return [];
  const years = [...counts.keys()];
  const [min, max] = [Math.min(...years), Math.max(...years)];
  return Array.from({ length: max - min + 1 }, (_, i) => ({ year: min + i, count: counts.get(min + i) ?? 0 }));
}

/** The most-read genres (ties broken by name), only books that have a genre. */
export function topGenres(books: StatBook[], genres: { id: number; name: string }[], limit = 5): { name: string; count: number }[] {
  const names = new Map(genres.map((g) => [g.id, g.name]));
  const counts = new Map<string, number>();
  for (const b of books) {
    const name = b.genre_id === null ? undefined : names.get(b.genre_id);
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export type GoalProgress = {
  goal: number;
  read: number;
  /** 0-100, capped. */
  percent: number;
  remaining: number;
  /** Books ahead (+) or behind (-) an even pace through the year. */
  paceDifference: number;
};

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate(); // month is 1-12

/** Day of the year (1-366) for "YYYY-MM-DD". */
function dayOfYear(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  let n = d;
  for (let i = 1; i < m; i++) n += daysInMonth(y, i);
  return n;
}

/**
 * Progress toward a yearly goal. `today` is the user's local date. The pace
 * compares books read with the share of the year that has passed:
 * goal x (day of year / days in year), rounded.
 */
export function goalProgress(read: number, goal: number, today: string): GoalProgress {
  const year = Number(today.slice(0, 4));
  const expected = Math.round((goal * dayOfYear(today)) / (isLeap(year) ? 366 : 365));
  return {
    goal,
    read,
    percent: Math.min(100, Math.round((read / goal) * 100)),
    remaining: Math.max(0, goal - read),
    paceDifference: read - expected,
  };
}

export type CalendarDay = { date: string; day: number; pages: number; level: 0 | 1 | 2 | 3 | 4 };

/**
 * A month of reading activity laid out in weeks (Monday first). `null` pads the
 * days before the 1st and after the last. `level` (0-4) scales with the pages
 * read that day relative to the busiest day of the month.
 */
export function activityCalendar(
  logs: { logged_on: string; pages_read: number }[],
  year: number,
  month: number, // 1-12
): { weeks: (CalendarDay | null)[][]; totalPages: number; activeDays: number } {
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;
  const pagesByDay = new Map<number, number>();
  for (const l of logs) {
    if (l.logged_on.startsWith(prefix)) {
      const day = Number(l.logged_on.slice(8, 10));
      pagesByDay.set(day, (pagesByDay.get(day) ?? 0) + l.pages_read);
    }
  }
  const busiest = Math.max(0, ...pagesByDay.values());
  // A day with a log but 0 pages read (e.g. page moved backwards) still counts as a visit.
  const loggedDays = new Set(logs.filter((l) => l.logged_on.startsWith(prefix)).map((l) => Number(l.logged_on.slice(8, 10))));

  const total = daysInMonth(year, month);
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // Monday = 0
  const cells: (CalendarDay | null)[] = Array(lead).fill(null);
  for (let day = 1; day <= total; day++) {
    const pages = pagesByDay.get(day) ?? 0;
    const level = !loggedDays.has(day) ? 0 : pages === 0 || busiest === 0 ? 1 : (Math.min(4, Math.max(1, Math.ceil((pages / busiest) * 4))) as 1 | 2 | 3 | 4);
    cells.push({ date: `${prefix}${String(day).padStart(2, "0")}`, day, pages, level: level as CalendarDay["level"] });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (CalendarDay | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return { weeks, totalPages: [...pagesByDay.values()].reduce((a, b) => a + b, 0), activeDays: loggedDays.size };
}

/** "2026-03" -> previous/next month keys ("2026-02", "2026-04"). */
export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
