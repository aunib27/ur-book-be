// The page count to use for a library book: the reader's own number when they
// set one, otherwise the book's (which for Open Library books may be an estimate).
export function effectivePageCount(override: number | null | undefined, bookPageCount: number | null | undefined): number | null {
  return override ?? bookPageCount ?? null;
}
