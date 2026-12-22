import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookCover } from "@/components/books/book-cover";
import { BookDescription } from "@/components/books/book-description";
import { RemoveBookButton } from "@/components/books/remove-book-button";
import { StatusChanger } from "@/components/books/status-changer";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile } from "@/lib/auth/user";
import { JournalForm } from "@/components/journal/journal-form";
import { ProgressForm } from "@/components/journal/progress-form";
import { GenreSelect } from "@/components/books/genre-select";
import { TagPicker } from "@/components/books/tag-picker";
import { PageCountForm } from "@/components/journal/page-count-form";
import { QuoteSection } from "@/components/journal/quotes";
import { getBookmarks, getGenres, getEntryTags, getQuotes, getUserTags } from "@/lib/books/extras";
import { getLibraryEntry, getReadingLogs } from "@/lib/books/library";
import { effectivePageCount } from "@/lib/books/page-count";
import { cleanDescription } from "@/lib/openlibrary/description";
import { formatDateString } from "@/lib/utils/dates";

export async function generateMetadata({ params }: PageProps<"/library/[userBookId]">): Promise<Metadata> {
  const { userBookId } = await params;
  const entry = await getLibraryEntry(userBookId);
  return { title: entry?.book.title ?? "Book" };
}

export default function BookDetailPage({ params }: PageProps<"/library/[userBookId]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <BookDetail params={params} />
    </Suspense>
  );
}

async function BookDetail({ params }: { params: PageProps<"/library/[userBookId]">["params"] }) {
  const { userBookId } = await params;
  const [entry, profile, logs, genres, entryTags, allTags, quotes, bookmarks] = await Promise.all([
    getLibraryEntry(userBookId),
    getProfile(),
    getReadingLogs(userBookId),
    getGenres(),
    getEntryTags(userBookId),
    getUserTags(),
    getQuotes(userBookId),
    getBookmarks(userBookId),
  ]);
  if (!entry) notFound();
  const { book } = entry;
  const pageCount = effectivePageCount(entry.page_count_override, book.page_count);
  // Shown in the user's own timezone (CLAUDE.md: dates use profile.timezone).
  const added = new Date(entry.created_at).toLocaleDateString("en-GB", {
    dateStyle: "medium",
    timeZone: profile?.timezone ?? "UTC",
  });
  const author = book.authors.join(", ");
  // Open Library text is tidied for display (the stored text is untouched); the reader's own text is shown as typed.
  const description = book.source === "openlibrary" ? cleanDescription(book.description) : (book.description ?? "").trim();

  const facts = [
    book.publication_year ? { label: "Published", value: String(book.publication_year) } : null,
    pageCount ? { label: "Pages", value: String(pageCount) } : null,
    book.isbn_13 ? { label: "ISBN-13", value: book.isbn_13 } : null,
    book.isbn_10 && !book.isbn_13 ? { label: "ISBN-10", value: book.isbn_10 } : null,
    { label: "Added", value: added },
  ].filter((f): f is { label: string; value: string } => f !== null);

  return (
    <div className="space-y-4 md:space-y-6">
      <Link
        href="/library"
        className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-input pr-2 text-[15px] font-semibold text-sage-deeper hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        Library
      </Link>

      {/* One column on phones. From 1024px: cover and status on the left, title and cards on the right. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-10 lg:gap-y-6">
        <BookCover
          title={book.title}
          author={author}
          coverUrl={book.cover_url}
          className="mx-auto w-[150px] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:w-full lg:self-start"
        />

        <div className="min-w-0 text-center lg:col-start-2 lg:row-start-1 lg:text-left">
          <h1 className="font-serif text-[28px] leading-tight font-semibold tracking-tight wrap-anywhere md:text-4xl">{book.title}</h1>
          {book.subtitle && <p className="mt-1 font-serif text-lg text-muted wrap-anywhere md:text-xl">{book.subtitle}</p>}
          {author && <p className="mt-2 text-base text-muted wrap-anywhere md:text-lg">{author}</p>}
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-start-3">
          <StatusChanger userBookId={entry.id} status={entry.status} />
        </div>

        <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-2">
          <section aria-labelledby="progress-heading" className={cardClass}>
            <h2 id="progress-heading" className={cardHeading}>
              Reading progress
            </h2>
            {entry.progress_percent !== null && entry.current_page === 0 && (
              <p className="mt-3 text-sm text-muted">
                Imported progress: {entry.progress_percent}%
                {pageCount ? ` (about ${Math.round((entry.progress_percent / 100) * pageCount)} pages, an estimate)` : ""}. Enter a page below to replace it.
              </p>
            )}
            <div className="mt-3">
              <ProgressForm userBookId={entry.id} currentPage={entry.current_page} pageCount={pageCount} />
            </div>
            {book.source === "openlibrary" && (
              <div className="mt-5 border-t border-line pt-4">
                <PageCountForm userBookId={entry.id} override={entry.page_count_override} bookPageCount={book.page_count} />
              </div>
            )}
            {logs.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <h3 className="text-sm font-medium text-muted">Recent updates</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {logs.map((log) => (
                    <li key={log.id} className="flex justify-between gap-4">
                      <span>{formatDateString(log.logged_on)}</span>
                      <span className="text-muted">
                        page {log.page}
                        {log.pages_read > 0 && ` (+${log.pages_read})`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section aria-labelledby="details-heading" className={cardClass}>
            <h2 id="details-heading" className="sr-only">
              Book details
            </h2>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="min-w-0">
                  <dt className="text-xs text-muted">{f.label}</dt>
                  <dd className="mt-0.5 text-[15px] font-semibold wrap-anywhere">{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 border-t border-line pt-4">
              <GenreSelect userBookId={entry.id} genreId={entry.genre_id} genres={genres} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
              <Link
                href={`/library/${entry.id}/edit`}
                className="inline-flex min-h-11 items-center font-medium text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
              >
                Edit details
              </Link>
              <span className="text-muted">
                {book.source === "openlibrary" ? (
                  <>
                    From{" "}
                    <a
                      href={`https://openlibrary.org${book.ol_edition_key ?? book.ol_work_key}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink"
                    >
                      Open Library
                    </a>
                  </>
                ) : (
                  "Added by you (private)"
                )}
              </span>
            </div>
          </section>

          {description && (
            <section aria-labelledby="about-heading" className={cardClass}>
              <h2 id="about-heading" className={cardHeading}>
                About this book
              </h2>
              <div className="mt-3">
                <BookDescription text={description} />
              </div>
            </section>
          )}

          <section aria-labelledby="journal-heading" className={cardClass}>
            <h2 id="journal-heading" className={cardHeading}>
              Your journal
            </h2>
            <p className="mt-1 text-sm text-muted">Your rating, reaction and review. Private to you.</p>
            <div className="mt-4">
              <JournalForm
                userBookId={entry.id}
                rating={entry.rating}
                reaction={entry.reaction}
                review={entry.review}
                startedAt={entry.started_at}
                finishedAt={entry.finished_at}
              />
            </div>
          </section>

          <section aria-labelledby="quotes-heading" className={cardClass}>
            <h2 id="quotes-heading" className={cardHeading}>
              Quotes
            </h2>
            <p className="mt-1 text-sm text-muted">Lines worth keeping. Private to you.</p>
            <div className="mt-4">
              <QuoteSection userBookId={entry.id} quotes={quotes} />
            </div>
          </section>

          {bookmarks.length > 0 && (
            <section aria-labelledby="bookmarks-heading" className={cardClass}>
              <h2 id="bookmarks-heading" className={cardHeading}>
                Bookmarks
              </h2>
              <ul className="mt-3 space-y-2">
                {bookmarks.map((b) => (
                  <li key={b.id} className="flex flex-wrap justify-between gap-x-4 text-sm">
                    <span className="min-w-0 wrap-anywhere">{b.label}</span>
                    {b.location_label && <span className="text-muted">{b.location_label}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={cardClass}>
            <TagPicker userBookId={entry.id} tags={entryTags} suggestions={allTags.map((t) => t.name)} />
          </section>

          <div className="pt-2">
            <RemoveBookButton userBookId={entry.id} title={book.title} />
          </div>
        </div>
      </div>
    </div>
  );
}

const cardClass = "min-w-0 rounded-card border border-line bg-surface p-5 shadow-soft md:p-6";
const cardHeading = "font-serif text-xl font-semibold";

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading book" className="space-y-6">
      <Skeleton className="h-6 w-20" />
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-10">
        <Skeleton className="mx-auto aspect-[2/3] w-[150px] lg:mx-0 lg:w-full" />
        <div className="space-y-3">
          <Skeleton className="mx-auto h-9 w-3/4 lg:mx-0" />
          <Skeleton className="mx-auto h-5 w-1/3 lg:mx-0" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    </div>
  );
}
