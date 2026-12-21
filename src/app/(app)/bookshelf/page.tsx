import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookCover } from "@/components/books/book-cover";
import { StarDisplay } from "@/components/books/star-display";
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

export default function BookshelfPage({ searchParams }: PageProps<"/bookshelf">) {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-brown">Bookshelf</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Books you&apos;ve read</h1>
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
        <Link href="/library" className="mt-4 block font-medium text-brown underline underline-offset-4 hover:text-ink">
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

  return (
    <div className="space-y-6">
      <form action="/bookshelf" method="get" role="search" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <Select label="Year" name="year" value={filters.year ?? ""} width="sm:w-36">
          <option value="">All years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
          {hasUndated && <option value="none">No finish date</option>}
        </Select>
        {genreOptions.length > 0 && (
          <Select label="Genre" name="genre" value={filters.genre ? String(filters.genre) : ""} width="sm:w-48">
            <option value="">All genres</option>
            {genreOptions.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </Select>
        )}
        <Select label="Rating" name="rating" value={filters.rating ? String(filters.rating) : ""} width="sm:w-40">
          <option value="">Any rating</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n === 5 ? "5 stars" : `${n} stars & up`}
            </option>
          ))}
        </Select>
        <Select label="Sort by" name="sort" value={filters.sort} width="sm:w-44">
          {SHELF_SORTS.map((s) => (
            <option key={s} value={s}>
              {SHELF_SORT_LABELS[s]}
            </option>
          ))}
        </Select>
        <button
          type="submit"
          className="rounded-input border border-line bg-surface px-5 py-2.5 text-base font-medium text-ink shadow-sm transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          Apply
        </button>
      </form>

      <p className="text-sm text-muted" aria-live="polite">
        {filtered ? `${items.length} of ${all.length}` : all.length} {all.length === 1 ? "book" : "books"}
      </p>

      {items.length === 0 ? (
        <EmptyState title="No books match">
          Try different filters.
          <Link href={shelfHref({ sort: filters.sort })} className="mt-4 block font-medium text-brown underline underline-offset-4 hover:text-ink">
            Clear filters
          </Link>
        </EmptyState>
      ) : (
        <div className="space-y-10">
          {groups.map((group) => (
            <section key={group.year || "all"} aria-labelledby={group.year ? `year-${group.year}` : undefined}>
              {group.year && (
                <h2 id={`year-${group.year}`} className="mb-4 border-b border-line pb-2 font-serif text-2xl font-semibold">
                  {group.year === "none" ? "No finish date" : group.year}
                </h2>
              )}
              <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <ShelfCard item={item} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ShelfCard({ item }: { item: ShelfItem }) {
  const author = item.book.authors.join(", ");
  return (
    <Link
      href={`/library/${item.id}`}
      className="group block rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brown"
    >
      <BookCover
        title={item.book.title}
        author={author}
        coverUrl={item.book.cover_url}
        className="transition-transform group-hover:-translate-y-0.5"
      />
      <h3 className="mt-3 line-clamp-2 font-serif text-base font-semibold leading-snug group-hover:underline">{item.book.title}</h3>
      {author && <p className="mt-0.5 line-clamp-1 text-sm text-muted">{author}</p>}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
        <StarDisplay rating={item.rating} />
        {item.finished_at && <span>{formatDateString(item.finished_at)}</span>}
      </div>
    </Link>
  );
}

function Select({
  label,
  name,
  value,
  width,
  children,
}: {
  label: string;
  name: string;
  value: string;
  width: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`shelf-${name}`} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={`shelf-${name}`}
        name={name}
        defaultValue={value}
        className={`mt-1.5 block w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown ${width}`}
      >
        {children}
      </select>
    </div>
  );
}

function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-surface px-6 py-12 text-center">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>
    </div>
  );
}

function ShelfSkeleton() {
  return (
    <div role="status" aria-label="Loading your bookshelf" className="space-y-6">
      <Skeleton className="h-12 w-full" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="aspect-[2/3] w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
