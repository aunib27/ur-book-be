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
import { getGenres, getEntryTags, getQuotes, getUserTags } from "@/lib/books/extras";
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
  const [entry, profile, logs, genres, entryTags, allTags, quotes] = await Promise.all([
    getLibraryEntry(userBookId),
    getProfile(),
    getReadingLogs(userBookId),
    getGenres(),
    getEntryTags(userBookId),
    getUserTags(),
    getQuotes(userBookId),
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
    <div className="space-y-10">
      <Link href="/library" className="inline-block py-1.5 text-sm text-muted underline-offset-4 hover:underline">
        ← Library
      </Link>

      <div className="grid gap-8 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-10">
        <BookCover title={book.title} author={author} coverUrl={book.cover_url} className="mx-auto w-40 sm:mx-0 sm:w-48" />

        <div className="min-w-0 space-y-6">
          <div>
            <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight wrap-anywhere sm:text-4xl">{book.title}</h1>
            {book.subtitle && <p className="mt-1 font-serif text-xl text-muted wrap-anywhere">{book.subtitle}</p>}
            {author && <p className="mt-3 text-lg text-ink wrap-anywhere">{author}</p>}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <StatusChanger userBookId={entry.id} status={entry.status} />
            <GenreSelect userBookId={entry.id} genreId={entry.genre_id} genres={genres} />
          </div>

          <TagPicker userBookId={entry.id} tags={entryTags} suggestions={allTags.map((t) => t.name)} />

          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="text-muted">{f.label}</dt>
                <dd className="mt-0.5 font-medium wrap-anywhere">{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link
              href={`/library/${entry.id}/edit`}
              className="inline-block py-1.5 font-medium text-brown underline underline-offset-4 hover:text-ink"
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
                    className="underline underline-offset-4 hover:text-ink"
                  >
                    Open Library
                  </a>
                </>
              ) : (
                "Added by you (private)"
              )}
            </span>
          </div>
        </div>
      </div>

      {description && (
        <section className="rounded-card border border-line bg-surface p-6 shadow-soft">
          <h2 className="font-serif text-xl font-semibold">About this book</h2>
          <div className="mt-3">
            <BookDescription text={description} />
          </div>
        </section>
      )}

      <section aria-labelledby="progress-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="progress-heading" className="font-serif text-xl font-semibold">
          Reading progress
        </h2>
        <div className="mt-4">
          <ProgressForm userBookId={entry.id} currentPage={entry.current_page} pageCount={pageCount} />
        </div>
        {book.source === "openlibrary" && (
          <div className="mt-6 border-t border-line pt-4">
            <PageCountForm userBookId={entry.id} override={entry.page_count_override} bookPageCount={book.page_count} />
          </div>
        )}
        {logs.length > 0 && (
          <div className="mt-6 border-t border-line pt-4">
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

      <section aria-labelledby="journal-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="journal-heading" className="font-serif text-xl font-semibold">
          Your journal
        </h2>
        <p className="mt-1 text-sm text-muted">Private to you.</p>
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

      <section aria-labelledby="quotes-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="quotes-heading" className="font-serif text-xl font-semibold">
          Quotes
        </h2>
        <p className="mt-1 text-sm text-muted">Lines worth keeping. Private to you.</p>
        <div className="mt-4">
          <QuoteSection userBookId={entry.id} quotes={quotes} />
        </div>
      </section>

      <div className="border-t border-line pt-6">
        <RemoveBookButton userBookId={entry.id} title={book.title} />
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading book" className="space-y-8">
      <Skeleton className="h-4 w-20" />
      <div className="grid gap-8 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <Skeleton className="mx-auto aspect-[2/3] w-40 sm:mx-0 sm:w-48" />
        <div className="space-y-3">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-11 w-64" />
        </div>
      </div>
    </div>
  );
}
