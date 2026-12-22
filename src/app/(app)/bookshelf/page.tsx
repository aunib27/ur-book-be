import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookCover } from "@/components/books/book-cover";
import { StarDisplay } from "@/components/books/star-display";
import { StatusChips } from "@/components/library/status-chips";
import { FilterSheet } from "@/components/ui/filter-sheet";
import { sheetFieldClass } from "@/components/ui/filter-sheet-styles";
import { Skeleton } from "@/components/ui/skeleton";
import { getShelfBooks } from "@/lib/books/bookshelf";
import {
  SHELF_SORTS,
  SHELF_SORT_LABELS,
  filterAndSortShelf,
  groupByYear,
  parseShelfFilters,
  shelfHref,
  shelfYears,
  type ShelfItem,
} from "@/lib/books/bookshelf-filters";
import { getGenres } from "@/lib/books/extras";
import { formatDateString } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Bookshelf" };

const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-sage px-5 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

export default function BookshelfPage({ searchParams }: PageProps<"/bookshelf">) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[13px] font-semibold tracking-[0.08em] text-brown-deep uppercase">Bookshelf</p>
        <h1 className="mt-1.5 font-serif text-[32px] leading-[1.1] font-semibold tracking-tight md:text-[40px]">Books you&apos;ve read</h1>
      </div>
      <Suspense fallback={<ShelfSkeleton />}>
        <ShelfContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ShelfContent({ searchParams }: { searchParams: PageProps<"/bookshelf">["searchParams"] }) {
  const filters = parseShelfFilters(await searchParams);
  const [all, genres] = await Promise.all([getShelfBooks(), getGenres()]);

  if (all.length === 0) {
    return (
      <EmptyState title="Your shelf is empty">
        Books you mark as Read appear here, on a shelf of covers.
        <Link href="/library" className={`${primaryButton} mt-5`}>
          Go to your library
        </Link>
      </EmptyState>
    );
  }

  const items = filterAndSortShelf(all, filters);
  const filtered = Boolean(filters.year || filters.genre || filters.rating);
  const { years, hasUndated } = shelfYears(all);
  const usedGenreIds = new Set(all.map((b) => b.genre_id));
  const genreOptions = genres.filter((g) => usedGenreIds.has(g.id));
  // Group under year headings only when the shelf is ordered by date (otherwise the order would be mixed up).
  const groups = filters.sort === "finished" ? groupByYear(items) : [{ year: "", items }];
  const yearChips = [
    { label: "All years", value: null as string | null },
    ...years.map((y) => ({ label: y, value: y })),
    ...(hasUndated ? [{ label: "No finish date", value: "none" }] : []),
  ].map((c) => ({ label: c.label, href: shelfHref({ ...filters, year: c.value }), active: filters.year === c.value }));
  // Year is a chip row on the page, so only the sheet's own settings count.
  const sheetActive = (filters.genre ? 1 : 0) + (filters.rating ? 1 : 0) + (filters.sort !== "finished" ? 1 : 0);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted" aria-live="polite">
        {filtered ? `${items.length} of ${all.length} ${all.length === 1 ? "book" : "books"}` : `${all.length} ${all.length === 1 ? "book" : "books"} on your shelf`}
      </p>
      <StatusChips chips={yearChips} label="Filter by year" />
      <div className="md:max-w-xs">
        <FilterSheet
          buttonLabel={genreOptions.length > 0 ? "Genre, rating, sort" : "Rating, sort"}
          action="/bookshelf"
          hidden={{ year: filters.year }}
          activeCount={sheetActive}
          resetHref={shelfHref({ year: filters.year })}
          wide
        >
          {genreOptions.length > 0 && (
            <Field label="Genre" name="genre">
              <select id="shelf-genre" name="genre" defaultValue={filters.genre ? String(filters.genre) : ""} className={sheetFieldClass}>
                <option value="">All genres</option>
                {genreOptions.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Rating" name="rating">
            <select id="shelf-rating" name="rating" defaultValue={filters.rating ? String(filters.rating) : ""} className={sheetFieldClass}>
              <option value="">Any rating</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n === 5 ? "5 stars" : `${n} stars & up`}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sort by" name="sort">
            <select id="shelf-sort" name="sort" defaultValue={filters.sort} className={sheetFieldClass}>
              {SHELF_SORTS.map((s) => (
                <option key={s} value={s}>
                  {SHELF_SORT_LABELS[s]}
                </option>
              ))}
            </select>
          </Field>
        </FilterSheet>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No books match">
          Try different filters.
          <Link href={shelfHref({ sort: filters.sort })} className={`${primaryButton} mt-5`}>
            Clear filters
          </Link>
        </EmptyState>
      ) : (
        <div className="space-y-8 pt-2">
          {groups.map((group) => (
            <section key={group.year || "all"} aria-labelledby={group.year ? `year-${group.year}` : undefined} aria-label={group.year ? undefined : "Your shelf"}>
              {group.year && (
                <h2 id={`year-${group.year}`} className="mb-3.5 font-serif text-2xl font-semibold">
                  {group.year === "none" ? "No finish date" : group.year}{" "}
                  <span className="font-sans text-sm font-medium text-muted">
                    {group.items.length} {group.items.length === 1 ? "book" : "books"}
                  </span>
                </h2>
              )}
              <Shelf items={group.items} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// Books per shelf row: 3 on phones, 4 from 640px, 5 from 768px, 6 from 1024px, 7 from 1280px.
const COLUMNS = [
  { cols: 3, show: "block", hide: "hidden" },
  { cols: 4, show: "sm:block", hide: "sm:hidden" },
  { cols: 5, show: "md:block", hide: "md:hidden" },
  { cols: 6, show: "lg:block", hide: "lg:hidden" },
  { cols: 7, show: "xl:block", hide: "xl:hidden" },
];

// Covers stand on a wooden shelf bar; the title and date sit under the bar. The
// bar is drawn under every cell with no gap between cells, so a row reads as one
// shelf. Empty "filler" cells (decorative) finish the last row at each width, so
// its shelf always runs the full width.
function Shelf({ items }: { items: ShelfItem[] }) {
  const fillers = Array.from({ length: 6 }, (_, i) =>
    COLUMNS.map(({ cols, show, hide }) => (i < (cols - (items.length % cols)) % cols ? show : hide)).join(" "),
  );
  return (
    <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <ShelfCard item={item} />
        </li>
      ))}
      {fillers.map((visibility, i) => (
        <li key={`filler-${i}`} aria-hidden="true" className={visibility}>
          <div className="px-[7px]">
            <div className="aspect-[2/3]" />
          </div>
          <ShelfBar />
        </li>
      ))}
    </ul>
  );
}

function ShelfBar() {
  return <div aria-hidden="true" className="h-3.5 bg-brown shadow-[0_4px_0_0_rgb(107_74_46/0.35)]" />;
}

function ShelfCard({ item }: { item: ShelfItem }) {
  const author = item.book.authors.join(", ");
  return (
    <Link
      href={`/library/${item.id}`}
      className="group block rounded-[6px] pb-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brown"
    >
      {/* The title below names the link, so the cover is hidden from screen readers. */}
      <div aria-hidden="true" className="px-[7px]">
        <BookCover title={item.book.title} author={author} coverUrl={item.book.cover_url} className="transition-transform group-hover:-translate-y-0.5" />
      </div>
      <ShelfBar />
      <div className="px-[7px] pt-3">
        <h3 className="line-clamp-2 text-[13px] leading-tight font-semibold wrap-anywhere group-hover:underline">{item.book.title}</h3>
        {item.finished_at && <p className="mt-0.5 text-xs text-muted">{formatDateString(item.finished_at)}</p>}
        {item.rating !== null && (
          <p className="mt-0.5">
            <StarDisplay rating={item.rating} />
          </p>
        )}
      </div>
    </Link>
  );
}

function Field({ label, name, children }: { label: string; name: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={`shelf-${name}`} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
    </div>
  );
}

function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-surface px-6 py-12 text-center">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <div className="mx-auto mt-2 flex max-w-md flex-col items-center text-muted">{children}</div>
    </div>
  );
}

function ShelfSkeleton() {
  return (
    <div role="status" aria-label="Loading your bookshelf" className="space-y-4">
      <Skeleton className="h-5 w-40" />
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-11 w-24 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-11 w-full md:max-w-xs" />
      <div className="grid grid-cols-3 gap-3.5 pt-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="aspect-[2/3] w-full" />
        ))}
      </div>
    </div>
  );
}
