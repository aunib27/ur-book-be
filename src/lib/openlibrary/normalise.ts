import { isValidIsbn10, isValidIsbn13, isbn10To13, cleanIsbn } from "@/lib/utils/isbn";
import { coverUrlFromId } from "./keys";
import { OpenLibraryError, type SharedBookData } from "./types";

// Turns Open Library's messy records into clean rows that satisfy the
// database's CHECK constraints (see supabase/migrations). Open Library data
// varies a lot, so every field is optional and anything odd becomes null
// rather than failing the whole add. Only a missing title is fatal.

export function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength).trimEnd() : trimmed;
}

/** First 4-digit year (1000-2100) found in text like "October 1, 1988" or "c1937". */
export function parseYear(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value >= 1000 && value <= 2100 ? value : null;
  if (typeof value !== "string") return null;
  const match = value.match(/(?<![0-9])(1[0-9]{3}|20[0-9]{2}|2100)(?![0-9])/);
  return match ? Number(match[1]) : null;
}

export function cleanPageCount(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value < 100000 ? value : null;
}

export function cleanAuthors(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const names = value
    .map((v) => cleanText(v, 200))
    .filter((v): v is string => v !== null);
  return [...new Set(names)].slice(0, 50);
}

/** Open Library descriptions are either a string or { type, value }. */
export function descriptionText(value: unknown): string | null {
  if (typeof value === "string") return cleanText(value, 20000);
  if (value && typeof value === "object" && "value" in value) return cleanText((value as { value: unknown }).value, 20000);
  return null;
}

/** First positive cover id from a list (Open Library uses -1 for "no cover"). */
export function firstCoverId(value: unknown): number | null {
  if (!Array.isArray(value)) return null;
  const id = value.find((v): v is number => typeof v === "number" && Number.isInteger(v) && v > 0);
  return id ?? null;
}

/** Best valid ISBN-13 from lists of ISBN-13s and ISBN-10s, plus the first valid ISBN-10. */
export function pickIsbns(isbn13List: unknown, isbn10List: unknown): { isbn_13: string | null; isbn_10: string | null } {
  const clean = (list: unknown) => (Array.isArray(list) ? list.filter((v): v is string => typeof v === "string").map(cleanIsbn) : []);
  const tens = clean(isbn10List).filter(isValidIsbn10);
  const thirteens = clean(isbn13List).filter(isValidIsbn13);
  return {
    isbn_13: thirteens[0] ?? (tens[0] ? isbn10To13(tens[0]) : null),
    isbn_10: tens[0] ?? null,
  };
}

type BookParts = {
  workKey: string | null;
  editionKey: string | null;
  title: unknown;
  subtitle?: unknown;
  authors: unknown;
  coverId: number | null;
  pageCount: unknown;
  publishDate: unknown;
  isbn13List?: unknown;
  isbn10List?: unknown;
  description?: unknown;
};

/** Combines the pieces fetched from Open Library into one database-ready book. */
export function buildSharedBook(parts: BookParts): SharedBookData {
  const title = cleanText(parts.title, 500);
  if (!title) throw new OpenLibraryError("invalid", "missing title");

  return {
    source: "openlibrary",
    ol_work_key: parts.workKey,
    ol_edition_key: parts.editionKey,
    ...pickIsbns(parts.isbn13List, parts.isbn10List),
    title,
    subtitle: cleanText(parts.subtitle, 500),
    authors: cleanAuthors(parts.authors),
    cover_url: parts.coverId ? coverUrlFromId(parts.coverId) : null,
    page_count: cleanPageCount(parts.pageCount),
    publication_year: parseYear(parts.publishDate),
    description: descriptionText(parts.description),
  };
}
