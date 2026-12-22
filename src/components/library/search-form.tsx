import type { LibraryFilters } from "@/lib/books/library-filters";

// A plain GET form: works without JavaScript and puts the search in the URL.
// It keeps the other filters (status, tag, sort) as hidden fields.
export function SearchForm({ filters }: { filters: LibraryFilters }) {
  return (
    <form action="/library" method="get" role="search" className="relative">
      {filters.status && <input type="hidden" name="status" value={filters.status} />}
      {filters.tag && <input type="hidden" name="tag" value={filters.tag} />}
      {filters.sort !== "added" && <input type="hidden" name="sort" value={filters.sort} />}
      <label htmlFor="library-q" className="sr-only">
        Search your library
      </label>
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute top-3.5 left-3.5 text-muted"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <input
        id="library-q"
        name="q"
        type="search"
        enterKeyHint="search"
        defaultValue={filters.q}
        maxLength={100}
        placeholder="Title or author"
        className="block h-12 w-full rounded-input border border-line bg-surface pr-3.5 pl-11 text-base text-ink shadow-sm hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brown md:max-w-md"
      />
      <button type="submit" className="sr-only">
        Search
      </button>
    </form>
  );
}
