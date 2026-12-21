import { z } from "zod";

// Bookshelf filters live in the URL (?year=2026&genre=7&rating=4&sort=title),
// like the library's, so they survive a refresh. Anything odd falls back to
// the default. The shelf shows status = read books only (BLUEPRINT 1.2 #2).

export const SHELF_SORTS = ["finished", "rating", "title"] as const;
export type ShelfSort = (typeof SHELF_SORTS)[number];

export const SHELF_SORT_LABELS: Record<ShelfSort, string> = {
  finished: "Date finished",
  rating: "Rating",
  title: "Title",
};

/** `year` is a 4-digit year, or "none" for books read without a finish date. */
export type ShelfFilters = { year: string | null; genre: number | null; rating: number | null; sort: ShelfSort };

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

const filtersSchema = z.object({
  year: z.preprocess(first, z.string().regex(/^(\d{4}|none)$/).nullable().catch(null)).default(null),
  genre: z.preprocess(first, z.coerce.number().int().min(1).max(32767).nullable().catch(null)).default(null),
  rating: z.preprocess(first, z.coerce.number().int().min(1).max(5).nullable().catch(null)).default(null),
  sort: z.preprocess(first, z.enum(SHELF_SORTS).catch("finished")).default("finished"),
});

export function parseShelfFilters(searchParams: Record<string, string | string[] | undefined>): ShelfFilters {
  // An empty value ("?genre=") means "not set"; z.coerce would turn it into 0.
  const cleaned = Object.fromEntries(Object.entries(searchParams).filter(([, v]) => v !== "" && v !== undefined));
  return filtersSchema.parse(cleaned);
}

export function shelfHref(filters: Partial<ShelfFilters>): string {
  const params = new URLSearchParams();
  if (filters.year) params.set("year", filters.year);
  if (filters.genre) params.set("genre", String(filters.genre));
  if (filters.rating) params.set("rating", String(filters.rating));
  if (filters.sort && filters.sort !== "finished") params.set("sort", filters.sort);
  const query = params.toString();
  return query ? `/bookshelf?${query}` : "/bookshelf";
}

export type ShelfItem = {
  id: string;
  rating: number | null;
  genre_id: number | null;
  finished_at: string | null;
  book: { title: string; authors: string[]; cover_url: string | null };
};

/** "2026-03-04" -> "2026"; no date -> "none" (matches the `year` filter values). */
export const yearOf = (item: Pick<ShelfItem, "finished_at">) => (item.finished_at ? item.finished_at.slice(0, 4) : "none");

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** Filter (year, genre, minimum rating) and sort. Pure, so it is easy to test. */
export function filterAndSortShelf<T extends ShelfItem>(items: T[], filters: ShelfFilters): T[] {
  const filtered = items.filter(
    (i) =>
      (!filters.year || yearOf(i) === filters.year) &&
      (!filters.genre || i.genre_id === filters.genre) &&
      (!filters.rating || (i.rating ?? 0) >= filters.rating),
  );
  const byTitle = (a: T, b: T) => collator.compare(a.book.title, b.book.title);
  const compare: Record<ShelfSort, (a: T, b: T) => number> = {
    // Newest finish first; undated books go last.
    finished: (a, b) => {
      if (!a.finished_at || !b.finished_at) return a.finished_at ? -1 : b.finished_at ? 1 : byTitle(a, b);
      return b.finished_at.localeCompare(a.finished_at) || byTitle(a, b);
    },
    // Highest first; unrated go last.
    rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byTitle(a, b),
    title: byTitle,
  };
  return [...filtered].sort(compare[filters.sort]);
}

/** Distinct finish years (newest first) among the books, and whether any have no date. */
export function shelfYears(items: Pick<ShelfItem, "finished_at">[]): { years: string[]; hasUndated: boolean } {
  const years = new Set<string>();
  let hasUndated = false;
  for (const i of items) {
    if (i.finished_at) years.add(i.finished_at.slice(0, 4));
    else hasUndated = true;
  }
  return { years: [...years].sort().reverse(), hasUndated };
}

/** Groups consecutive items by finish year (for "2026", "2025", "No finish date" headings). Keeps the given order. */
export function groupByYear<T extends ShelfItem>(items: T[]): { year: string; items: T[] }[] {
  const groups: { year: string; items: T[] }[] = [];
  for (const item of items) {
    const year = yearOf(item);
    const last = groups[groups.length - 1];
    if (last && last.year === year) last.items.push(item);
    else groups.push({ year, items: [item] });
  }
  return groups;
}
