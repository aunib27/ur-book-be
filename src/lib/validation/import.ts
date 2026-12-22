import { z } from "zod";
import { READING_STATUSES } from "@/lib/books/status";
import { isOpenLibraryKey } from "@/lib/openlibrary/keys";

// What the browser may send to the import actions (BLUEPRINT M14). Sizes are
// generous on purpose: the database skips an over-long highlight and counts it,
// instead of one long highlight failing the whole book.

/** The browser sends at most this many books per request... */
export const IMPORT_CHUNK_MAX_BOOKS = 10;
/** ...and at most this many bytes of JSON (Next's Server Action limit is 1 MB). */
export const IMPORT_CHUNK_MAX_BYTES = 700_000;
export const MATCH_MAX_TITLES = 8;

const highlightSchema = z.object({
  text: z.string().min(1).max(100_000),
  section: z.string().max(1000),
  note: z.string().max(100_000),
});
const bookmarkSchema = z.object({
  label: z.string().min(1).max(1000),
  location: z.string().max(1000).nullable(),
});

export const importBookSchema = z.object({
  title: z.string().trim().min(1).max(500),
  /** The Open Library key the reader confirmed, or null to add a private book. */
  olKey: z.string().refine(isOpenLibraryKey).nullable(),
  status: z.enum(READING_STATUSES),
  /** Only for reliably matched books; null otherwise. */
  progressPercent: z.number().int().min(0).max(100).nullable(),
  highlights: z.array(highlightSchema).max(5000),
  bookmarks: z.array(bookmarkSchema).max(500),
});

export const importChunkSchema = z.object({
  books: z.array(importBookSchema).min(1).max(IMPORT_CHUNK_MAX_BOOKS),
});

export const matchTitlesSchema = z.object({
  titles: z.array(z.string().trim().min(1).max(500)).min(1).max(MATCH_MAX_TITLES),
});

export type ImportBookInput = z.infer<typeof importBookSchema>;

export type ImportBookResult =
  | {
      ok: true;
      result: "created" | "merged";
      quotesAdded: number;
      quotesExisting: number;
      quotesInvalid: number;
      bookmarksAdded: number;
      bookmarksExisting: number;
      bookmarksInvalid: number;
    }
  | { ok: false; message: string; retryable: boolean };

export type MatchCandidate = {
  key: string;
  title: string;
  authors: string[];
  year: number | null;
  pageCount: number | null;
  coverUrl: string | null;
  inLibrary: boolean;
};

export type TitleMatch = {
  title: string;
  candidates: MatchCandidate[];
  /** Index of a candidate whose title equals the search title, if any. */
  confident: number | null;
  /** True when a previous Lithium import already created this book. */
  alreadyImported: boolean;
  /** True when Open Library could not be reached for this title. */
  failed: boolean;
};
