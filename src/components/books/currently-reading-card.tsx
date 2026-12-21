import Link from "next/link";
import { ProgressForm } from "@/components/journal/progress-form";
import { BookCover } from "./book-cover";

type CurrentlyReadingCardProps = {
  userBookId: string;
  currentPage: number;
  book: { title: string; authors: string[]; cover_url: string | null; page_count: number | null };
};

// One book on the dashboard: cover, title and the quick progress update.
export function CurrentlyReadingCard({ userBookId, currentPage, book }: CurrentlyReadingCardProps) {
  const author = book.authors.join(", ");
  return (
    <article className="flex gap-4 rounded-card border border-line bg-surface p-4 shadow-soft sm:gap-5 sm:p-5">
      <Link
        href={`/library/${userBookId}`}
        // The title link beside it already names this destination, so the
        // cover link is hidden from screen readers and the tab order (an
        // aria-label that differs from the cover's visible text also fails WCAG 2.5.3).
        aria-hidden="true"
        tabIndex={-1}
        className="w-20 shrink-0 self-start rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown sm:w-24"
      >
        <BookCover title={book.title} author={author} coverUrl={book.cover_url} />
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="font-serif text-lg font-semibold leading-snug wrap-anywhere">
          <Link href={`/library/${userBookId}`} className="hover:underline">
            {book.title}
          </Link>
        </h3>
        {author && <p className="mt-0.5 text-sm text-muted wrap-anywhere">{author}</p>}
        <div className="mt-4">
          <ProgressForm userBookId={userBookId} currentPage={currentPage} pageCount={book.page_count} bookTitle={book.title} />
        </div>
      </div>
    </article>
  );
}
