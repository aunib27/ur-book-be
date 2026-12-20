// What the app needs from Open Library, in our own shapes.

/** One search hit, as sent to the browser. */
export type SearchResult = {
  /**
   * The Open Library key the "Add" button sends back to the server: the best
   * edition (/books/OL...M) when there is one, otherwise the work (/works/OL...W).
   * It is only an identifier; the server fetches the real data itself.
   */
  key: string;
  workKey: string;
  editionKey: string | null;
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  pageCount: number | null;
  coverUrl: string | null;
};

/** A book ready to be stored in the shared `books` table (source = 'openlibrary'). */
export type SharedBookData = {
  source: "openlibrary";
  ol_work_key: string | null;
  ol_edition_key: string | null;
  isbn_13: string | null;
  isbn_10: string | null;
  title: string;
  subtitle: string | null;
  authors: string[];
  cover_url: string | null;
  page_count: number | null;
  publication_year: number | null;
  description: string | null;
};

export type OpenLibraryErrorKind = "timeout" | "unavailable" | "not_found" | "invalid";

export class OpenLibraryError extends Error {
  constructor(
    public kind: OpenLibraryErrorKind,
    message?: string,
  ) {
    super(message ?? kind);
    this.name = "OpenLibraryError";
  }
}

/** A friendly sentence for each kind of failure. */
export function openLibraryErrorMessage(error: unknown): string {
  if (error instanceof OpenLibraryError) {
    switch (error.kind) {
      case "timeout":
        return "Open Library is taking too long to answer. Please try again in a moment.";
      case "not_found":
        return "Open Library doesn't have that book any more. Try searching again.";
      case "invalid":
        return "Open Library's record for that book is incomplete, so it can't be added.";
      case "unavailable":
        return "Open Library isn't responding right now. Please try again in a few minutes.";
    }
  }
  return "Something went wrong. Please try again.";
}
