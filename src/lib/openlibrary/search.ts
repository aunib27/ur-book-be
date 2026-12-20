import "server-only";
import { looksLikeIsbn, toIsbn13, cleanIsbn } from "@/lib/utils/isbn";
import { olFetchJson } from "./client";
import { coverUrlFromId } from "./keys";
import { cleanAuthors, cleanPageCount, cleanText, parseYear } from "./normalise";
import type { SearchResult } from "./types";

const SEARCH_FIELDS = [
  "key",
  "title",
  "author_name",
  "first_publish_year",
  "cover_i",
  "cover_edition_key",
  "number_of_pages_median",
].join(",");

type SearchDoc = {
  key?: unknown;
  title?: unknown;
  author_name?: unknown;
  first_publish_year?: unknown;
  cover_i?: unknown;
  cover_edition_key?: unknown;
  number_of_pages_median?: unknown;
};

type SearchResponse = { docs?: SearchDoc[] };

export const SEARCH_LIMIT = 12;

/** Builds the Open Library query. An ISBN gets the exact `isbn:` search. */
export function buildQuery(input: string): string {
  const text = input.trim();
  if (looksLikeIsbn(text)) {
    return `isbn:${toIsbn13(text) ?? cleanIsbn(text)}`;
  }
  return text;
}

export function toSearchResult(doc: SearchDoc): SearchResult | null {
  const workKey = typeof doc.key === "string" && /^\/works\/OL[0-9]+W$/.test(doc.key) ? doc.key : null;
  const title = cleanText(doc.title, 500);
  if (!workKey || !title) return null;

  const editionKey =
    typeof doc.cover_edition_key === "string" && /^OL[0-9]+M$/.test(doc.cover_edition_key)
      ? `/books/${doc.cover_edition_key}`
      : null;
  const coverId = typeof doc.cover_i === "number" && doc.cover_i > 0 ? doc.cover_i : null;

  return {
    key: editionKey ?? workKey,
    workKey,
    editionKey,
    title,
    authors: cleanAuthors(doc.author_name).slice(0, 5),
    firstPublishYear: parseYear(doc.first_publish_year),
    pageCount: cleanPageCount(doc.number_of_pages_median),
    coverUrl: coverId ? coverUrlFromId(coverId) : null,
  };
}

/** Searches Open Library by title, author or ISBN. Throws OpenLibraryError on failure. */
export async function searchOpenLibrary(input: string): Promise<SearchResult[]> {
  const q = encodeURIComponent(buildQuery(input));
  const data = await olFetchJson<SearchResponse>(
    `/search.json?q=${q}&limit=${SEARCH_LIMIT}&fields=${SEARCH_FIELDS}`,
  );
  const docs = Array.isArray(data.docs) ? data.docs : [];
  return docs.map(toSearchResult).filter((r): r is SearchResult => r !== null);
}
