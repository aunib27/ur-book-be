import Link from "next/link";
import type { LibraryItem } from "@/lib/books/library-filters";
import { BookCover } from "./book-cover";
import { StatusBadge } from "./status-badge";

// The library's cover grid. Each card links to the book's detail page.
export function BookGrid({ items }: { items: LibraryItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((item) => (
        <li key={item.id}>
          <BookCard item={item} />
        </li>
      ))}
    </ul>
  );
}

function BookCard({ item }: { item: LibraryItem }) {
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
      <h2 className="mt-3 line-clamp-2 font-serif text-base font-semibold leading-snug group-hover:underline">
        {item.book.title}
      </h2>
      {author && <p className="mt-0.5 line-clamp-1 text-sm text-muted">{author}</p>}
      <div className="mt-2">
        <StatusBadge status={item.status} />
      </div>
    </Link>
  );
}
