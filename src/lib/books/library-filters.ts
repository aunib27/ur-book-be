import { z } from "zod";
import { READING_STATUSES, type ReadingStatus } from "./status";

// Library filters live in the URL (?status=read&q=tolkien&sort=title), so they
// survive a refresh and can be bookmarked (BLUEPRINT M6). Anything odd in the
// URL quietly falls back to the default instead of erroring.

export const LIBRARY_SORTS = ["added", "title", "author", "finished"] as const;
export type LibrarySort = (typeof LIBRARY_SORTS)[number];

export const SORT_LABELS: Record<LibrarySort, string> = {
  added: "Recently added",
  title: "Title",
  author: "Author",
  finished: "Date finished",
};

export type LibraryFilters = { status: ReadingStatus | null; q: string; sort: LibrarySort; tag: string | null };

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

const filtersSchema = z.object({
  status: z.preprocess(first, z.enum(READING_STATUSES).nullable().catch(null)).default(null),
  q: z.preprocess(first, z.string().trim().max(100).catch("")).default(""),
  sort: z.preprocess(first, z.enum(LIBRARY_SORTS).catch("added")).default("added"),
  tag: z.preprocess(first, z.uuid().nullable().catch(null)).default(null),
});

export function parseLibraryFilters(searchParams: Record<string, string | string[] | undefined>): LibraryFilters {
  return filtersSchema.parse(searchParams);
}

/** Builds "/library?..." keeping only non-default values, so URLs stay short. */
export function libraryHref(filters: Partial<LibraryFilters>): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.sort && filters.sort !== "added") params.set("sort", filters.sort);
  const query = params.toString();
  return query ? `/library?${query}` : "/library";
}

export type LibraryItem = {
  id: string;
  status: ReadingStatus;
  created_at: string;
  finished_at: string | null;
  /** Ids of the tags on this book. Optional so callers without tags still type-check. */
  user_book_tags?: { tag_id: string }[];
  /** Progress for the grid card (optional: only the library page loads it). */
  current_page?: number;
  book: { title: string; authors: string[]; cover_url: string | null; page_count?: number | null };
};

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** Lower-cases and strips accents so "brontë" matches "Bronte". */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Applies status filter, text search (title or any author) and sort. Pure, so it is easy to test. */
export function filterAndSort<T extends LibraryItem>(items: T[], filters: LibraryFilters): T[] {
  const needle = fold(filters.q);
  const filtered = items.filter(
    (item) =>
      (!filters.status || item.status === filters.status) &&
      (!filters.tag || (item.user_book_tags ?? []).some((t) => t.tag_id === filters.tag)) &&
      (!needle || fold(item.book.title).includes(needle) || item.book.authors.some((a) => fold(a).includes(needle))),
  );

  const byAdded = (a: T, b: T) => b.created_at.localeCompare(a.created_at);
  const byTitle = (a: T, b: T) => collator.compare(a.book.title, b.book.title);

  const compare: Record<LibrarySort, (a: T, b: T) => number> = {
    added: byAdded,
    title: (a, b) => byTitle(a, b) || byAdded(a, b),
    // Books without an author go last.
    author: (a, b) => {
      const x = a.book.authors[0], y = b.book.authors[0];
      if (!x || !y) return x ? -1 : y ? 1 : byTitle(a, b);
      return collator.compare(x, y) || byTitle(a, b);
    },
    // Newest finish first; unfinished books go last.
    finished: (a, b) => {
      if (!a.finished_at || !b.finished_at) return a.finished_at ? -1 : b.finished_at ? 1 : byAdded(a, b);
      return b.finished_at.localeCompare(a.finished_at) || byTitle(a, b);
    },
  };

  return [...filtered].sort(compare[filters.sort]);
}
