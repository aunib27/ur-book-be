import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookGrid } from "@/components/books/book-grid";
import { FiltersSheet } from "@/components/library/filters-sheet";
import { SearchForm } from "@/components/library/search-form";
import { StatusChips } from "@/components/library/status-chips";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserTags } from "@/lib/books/extras";
import { getLibrary } from "@/lib/books/library";
import { SORT_LABELS, filterAndSort, libraryHref, parseLibraryFilters } from "@/lib/books/library-filters";
import { READING_STATUSES, STATUS_LABELS } from "@/lib/books/status";

export const metadata: Metadata = { title: "Library" };

const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-sage px-5 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

export default function LibraryPage({ searchParams }: PageProps<"/library">) {
  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold tracking-[0.08em] text-brown-deep uppercase">Library</p>
          <h1 className="mt-1.5 font-serif text-[32px] leading-[1.1] font-semibold tracking-tight wrap-anywhere md:text-[40px]">
            Your books
          </h1>
        </div>
        {/* From 768px the sidebar and rail have their own "Add a book". */}
        <Link href="/library/add" className={`${primaryButton} shrink-0 md:hidden`}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add
          <span className="sr-only"> a book</span>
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
        <Link href="/library/add" className={`${primaryButton} mt-5`}>
          Add your first book
        </Link>
      </EmptyState>
    );
  }

  const items = filterAndSort(all, filters);
  const filtered = Boolean(filters.status || filters.q || filters.tag);
  const chips = [{ value: null, label: "All" }, ...READING_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))].map((tab) => ({
    label: tab.label,
    href: libraryHref({ ...filters, status: tab.value }),
    active: filters.status === tab.value,
  }));

  return (
    <div className="space-y-4">
      <SearchForm filters={filters} />
      <StatusChips chips={chips} />
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-muted" aria-live="polite">
          {filtered ? `${items.length} of ${all.length}` : all.length} {all.length === 1 ? "book" : "books"}
          {filters.sort !== "added" && ` · Sorted by ${SORT_LABELS[filters.sort].toLowerCase()}`}
        </p>
        <FiltersSheet filters={filters} tags={tags} resetHref={libraryHref({ status: filters.status, q: filters.q })} />
      </div>
      {items.length === 0 ? (
        <EmptyState title="No books match">
          Try a different search or status.
          <Link href={libraryHref({ sort: filters.sort })} className={`${primaryButton} mt-5`}>
            Clear filters
          </Link>
        </EmptyState>
      ) : (
        <div className="pt-2">
          <BookGrid items={items} />
        </div>
      )}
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

function LibrarySkeleton() {
  return (
    <div role="status" aria-label="Loading your library" className="space-y-4">
      <Skeleton className="h-12 w-full md:max-w-md" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-11 w-24 rounded-full" />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-11 w-28" />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 pt-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="aspect-[2/3] w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
