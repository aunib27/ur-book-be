// Shapes shared by the Lithium parsers. Pure data, no browser or server code.

export type Highlight = { text: string; section: string; note: string };
export type Bookmark = { label: string; location: string | null };

/** One book from the Lithium export ZIP. */
export type ExportBook = { title: string; highlights: Highlight[]; bookmarks: Bookmark[] };

/** One book from the .libak backup. It has no title: only a hash and progress. */
export type LibakBook = {
  hash: string;
  /** Reading position 0..1, or null when the backup has none. */
  progress: number | null;
  addedAt: number | null;
  lastOpenedAt: number | null;
  /** The highlighted texts (used only to link the book to an export title). */
  highlightTexts: string[];
};

export type Libak = { versionCode: number; appVersion: string | null; books: LibakBook[] };

export type LinkLevel = "strong" | "weak";
export type BookLink = { level: LinkLevel; libak: LibakBook; sharedHighlights: number };

/** Hard limits (docs/LITHIUM_IMPORT_PLAN.md section 6). */
export const LIMITS = {
  zipBytes: 25 * 1024 * 1024,
  libakBytes: 50 * 1024 * 1024,
  entryBytes: 20 * 1024 * 1024,
  entries: 5000,
  books: 2000,
  highlights: 20000,
} as const;

/** An error with a message that is safe to show to the reader. */
export class ImportError extends Error {
  constructor(
    public readonly code:
      | "not_a_zip"
      | "zip_unsupported"
      | "zip_too_large"
      | "browser_unsupported"
      | "empty_export"
      | "not_a_libak"
      | "libak_version"
      | "libak_corrupt"
      | "too_many",
    message: string,
  ) {
    super(message);
    this.name = "ImportError";
  }
}
