import Link from "next/link";
import type { LibraryItem } from "@/lib/books/library-filters";
import { BookCover } from "./book-cover";
import { StatusBadge } from "./status-badge";

// The library's cover grid: 2 columns on phones, 3 at 640px, 4 at 768px, 5 at
// 1024px and 6 at 1280px. Each card links to the book's detail page.
export function BookGrid({ items }: { items: LibraryItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <BookCard item={item} />
        </li>
      ))}
    </ul>
  );
}

// Percent read for a book in progress, or null when there is no page count.
function progressOf(item: LibraryItem): number | null {
  const total = item.book.page_count;
  if (item.status !== "currently_reading" || !total || item.current_page === undefined) return null;
  return Math.min(100, Math.round((item.current_page / total) * 100));
}

function BookCard({ item }: { item: LibraryItem }) {
  const author = item.book.authors.join(", ");
  const percent = progressOf(item);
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
      {/* Two lines are always reserved for the title, so cards in a row line up. */}
      <h2 className="mt-2.5 line-clamp-2 min-h-[2.75rem] font-serif text-base leading-snug font-semibold wrap-anywhere group-hover:underline">
        {item.book.title}
      </h2>
      {/* The author line keeps its height even when empty, so cards in a row line up. */}
      <p className="mt-0.5 line-clamp-1 min-h-5 text-sm text-muted wrap-anywhere">{author}</p>
      <div className="mt-2">
        <StatusBadge status={item.status} detail={percent !== null ? `${percent}%` : undefined} />
        {percent !== null && (
          <div aria-hidden="true" className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-sand">
            <div className="h-full rounded-full bg-sage-deep" style={{ width: `${percent}%` }} />
          </div>
        )}
      </div>
    </Link>
  );
}
