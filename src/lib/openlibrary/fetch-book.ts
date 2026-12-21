import "server-only";
import { olFetchJson } from "./client";
import { firstCoverId, buildSharedBook, cleanAuthors, cleanPageCount } from "./normalise";
import { isEditionKey, isWorkKey, olidOf } from "./keys";
import { OpenLibraryError, type SharedBookData } from "./types";

// Fetches ONE book's details from Open Library, on the server, from a key.
// The browser only ever sends the key; every value stored in `books` comes
// from here, so a user can't smuggle in fake titles or covers for the shared
// catalogue.

type EditionJson = {
  title?: unknown;
  subtitle?: unknown;
  works?: { key?: unknown }[];
  isbn_13?: unknown;
  isbn_10?: unknown;
  number_of_pages?: unknown;
  covers?: unknown;
  publish_date?: unknown;
  description?: unknown;
};

type WorkJson = {
  title?: unknown;
  description?: unknown;
  covers?: unknown;
  first_publish_date?: unknown;
};

type BibData = Record<string, { authors?: { name?: unknown }[] } | undefined>;

type SearchJson = {
  docs?: {
    author_name?: unknown;
    cover_i?: unknown;
    cover_edition_key?: unknown;
    first_publish_year?: unknown;
    number_of_pages_median?: unknown;
  }[];
};

/** Work description, best effort: a missing work page must not block adding the book. */
async function tryWork(workKey: string | null): Promise<WorkJson | null> {
  if (!workKey) return null;
  try {
    return await olFetchJson<WorkJson>(`${workKey}.json`);
  } catch {
    return null;
  }
}

/**
 * Many editions have no page count on Open Library even though other editions
 * of the same book do. Falls back to the median across all editions of the
 * work: an estimate, but good enough for a progress bar. Best effort (null on any failure).
 */
async function medianPages(workKey: string | null): Promise<number | null> {
  if (!workKey) return null;
  try {
    const search = await olFetchJson<SearchJson>(
      `/search.json?q=${encodeURIComponent(`key:${workKey}`)}&limit=1&fields=number_of_pages_median`,
    );
    return cleanPageCount(search.docs?.[0]?.number_of_pages_median);
  } catch {
    return null;
  }
}

async function fromEdition(editionKey: string): Promise<SharedBookData> {
  const olid = olidOf(editionKey);
  const [edition, bib] = await Promise.all([
    olFetchJson<EditionJson>(`${editionKey}.json`),
    // The edition record only holds author ids; this endpoint has the names.
    olFetchJson<BibData>(`/api/books?bibkeys=OLID:${olid}&format=json&jscmd=data`).catch(() => ({}) as BibData),
  ]);

  const rawWorkKey = edition.works?.[0]?.key;
  const workKey = typeof rawWorkKey === "string" && isWorkKey(rawWorkKey) ? rawWorkKey : null;
  const work = edition.description ? null : await tryWork(workKey);

  const authors = bib[`OLID:${olid}`]?.authors?.map((a) => a.name) ?? [];

  return buildSharedBook({
    workKey,
    editionKey,
    title: edition.title,
    subtitle: edition.subtitle,
    authors,
    coverId: firstCoverId(edition.covers) ?? firstCoverId(work?.covers),
    // This edition's own count when it has one; otherwise the work's median.
    pageCount: cleanPageCount(edition.number_of_pages) ?? (await medianPages(workKey)),
    publishDate: edition.publish_date,
    isbn13List: edition.isbn_13,
    isbn10List: edition.isbn_10,
    description: edition.description ?? work?.description,
  });
}

async function fromWork(workKey: string): Promise<SharedBookData> {
  const [work, search] = await Promise.all([
    olFetchJson<WorkJson>(`${workKey}.json`),
    olFetchJson<SearchJson>(
      `/search.json?q=${encodeURIComponent(`key:${workKey}`)}&limit=1&fields=author_name,cover_i,cover_edition_key,first_publish_year,number_of_pages_median`,
    ).catch(() => ({}) as SearchJson),
  ]);
  const doc = search.docs?.[0];

  return buildSharedBook({
    workKey,
    editionKey: null,
    title: work.title,
    authors: cleanAuthors(doc?.author_name),
    coverId: firstCoverId(work.covers) ?? (typeof doc?.cover_i === "number" && doc.cover_i > 0 ? doc.cover_i : null),
    pageCount: doc?.number_of_pages_median,
    publishDate: work.first_publish_date ?? doc?.first_publish_year,
    description: work.description,
  });
}

/** `key` must already be validated as an edition or work key. */
export async function fetchOpenLibraryBook(key: string): Promise<SharedBookData> {
  if (isEditionKey(key)) return fromEdition(key);
  if (isWorkKey(key)) return fromWork(key);
  throw new OpenLibraryError("invalid", "bad key");
}
