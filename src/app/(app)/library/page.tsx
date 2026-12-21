import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookGrid } from "@/components/books/book-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserTags } from "@/lib/books/extras";
import { getLibrary } from "@/lib/books/library";
import {
  LIBRARY_SORTS,
  SORT_LABELS,
  filterAndSort,
  libraryHref,
  parseLibraryFilters,
  type LibraryFilters,
} from "@/lib/books/library-filters";
import { READING_STATUSES, STATUS_LABELS } from "@/lib/books/status";

export const metadata: Metadata = { title: "Library" };

export default function LibraryPage({ searchParams }: PageProps<"/library">) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-brown">Library</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Your books</h1>
        </div>
        <Link
          href="/library/add"
          className="rounded-input bg-sage px-5 py-3 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          Add a book
        </Link>
      </div>
      <Suspense fallback={<LibrarySkeleton />}>
        <LibraryContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LibraryContent({ searchParams }: { searchParams: PageProps<"/library">["searchParams"] }) {
  const filters = parseLibraryFilters(await searchParams);
  const [all, tags] = await Promise.all([getLibrary(), getUserTags()]);

  if (all.length === 0) {
    return (
      <EmptyState title="Your library is empty">
        Search Open Library or add a book by hand, and it will appear here.
        <Link href="/library/add" className="mt-4 block font-medium text-brown underline underline-offset-4 hover:text-ink">
          Add your first book
        </Link>
      </EmptyState>
    );
  }

  const items = filterAndSort(all, filters);
  const filtered = Boolean(filters.status || filters.q || filters.tag);

  return (
    <div className="space-y-6">
      <StatusTabs filters={filters} />
      <SearchAndSort filters={filters} tags={tags} />
      <p className="text-sm text-muted" aria-live="polite">
        {filtered ? `${items.length} of ${all.length}` : all.length} {all.length === 1 ? "book" : "books"}
      </p>
      {items.length === 0 ? (
        <EmptyState title="No books match">
          Try a different search or status.
          <Link href={libraryHref({ sort: filters.sort })} className="mt-4 block font-medium text-brown underline underline-offset-4 hover:text-ink">
            Clear filters
          </Link>
        </EmptyState>
      ) : (
        <BookGrid items={items} />
      )}
    </div>
  );
}

function StatusTabs({ filters }: { filters: LibraryFilters }) {
  const tabs = [{ value: null, label: "All" }, ...READING_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))];
  return (
    <nav aria-label="Filter by status" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {tabs.map((tab) => {
        const active = filters.status === tab.value;
        return (
          <Link
            key={tab.label}
            href={libraryHref({ ...filters, status: tab.value })}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown ${
              active ? "border-sage bg-sage text-ink" : "border-line bg-surface text-ink hover:border-sage"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

// A plain GET form: works without JavaScript and puts the filters in the URL.
function SearchAndSort({ filters, tags }: { filters: LibraryFilters; tags: { id: string; name: string }[] }) {
  return (
    <form action="/library" method="get" role="search" className="flex flex-col gap-3 sm:flex-row sm:items-end">
      {filters.status && <input type="hidden" name="status" value={filters.status} />}
      <div className="flex-1">
        <label htmlFor="library-q" className="block text-sm font-medium text-ink">
          Search your library
        </label>
        <input
          id="library-q"
          name="q"
          type="search"
          defaultValue={filters.q}
          maxLength={100}
          placeholder="Title or author"
          className="mt-1.5 block w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown"
        />
      </div>
      {tags.length > 0 && (
        <div>
          <label htmlFor="library-tag" className="block text-sm font-medium text-ink">
            Tag
          </label>
          <select
            id="library-tag"
            name="tag"
            defaultValue={filters.tag ?? ""}
            className="mt-1.5 block w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown sm:w-44"
          >
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor="library-sort" className="block text-sm font-medium text-ink">
          Sort by
        </label>
        <select
          id="library-sort"
          name="sort"
          defaultValue={filters.sort}
          className="mt-1.5 block w-full rounded-input border border-line bg-surface px-3.5 py-2.5 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown sm:w-48"
        >
          {LIBRARY_SORTS.map((s) => (
            <option key={s} value={s}>
              {SORT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className="rounded-input border border-line bg-surface px-5 py-2.5 text-base font-medium text-ink shadow-sm transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        Apply
      </button>
    </form>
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

function LibrarySkeleton() {
  return (
    <div role="status" aria-label="Loading your library" className="space-y-6">
      <div className="flex gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-full" />
        ))}
      </div>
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
