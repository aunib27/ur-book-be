import Link from "next/link";
import { BookCover } from "@/components/books/book-cover";
import { StarDisplay } from "@/components/books/star-display";
import { formatDateString } from "@/lib/utils/dates";

type Item = {
  id: string;
  rating: number | null;
  finished_at: string | null;
  book: { title: string; authors: string[]; cover_url: string | null };
};

// Hide the extra tiles on narrower screens so every row is full: 3 below 640px,
// 5 from 640px, 6 from 1024px.
const visibility = ["", "", "", "hidden sm:block", "hidden sm:block", "hidden lg:block"];

// The "Recently finished" row of covers (real cover, or the typographic fallback).
export function RecentFinished({ items }: { items: Item[] }) {
  return (
    <ul className="grid grid-cols-3 gap-3.5 sm:grid-cols-5 sm:gap-4 lg:grid-cols-6">
      {items.slice(0, 6).map((item, i) => {
        const author = item.book.authors.join(", ");
        return (
          <li key={item.id} className={`min-w-0 ${visibility[i]}`}>
            <Link
              href={`/library/${item.id}`}
              className="block rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
            >
              {/* The title below names the link, so the cover is hidden from screen readers. */}
              <div aria-hidden="true">
                <BookCover title={item.book.title} author={author} coverUrl={item.book.cover_url} />
              </div>
              <span className="mt-2 line-clamp-2 text-[13px] leading-snug text-ink wrap-anywhere">{item.book.title}</span>
              {item.finished_at && <span className="block text-xs text-muted">{formatDateString(item.finished_at)}</span>}
              {item.rating !== null && (
                <span className="mt-0.5 block">
                  <StarDisplay rating={item.rating} />
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
