// Text normalisation shared by linking, matching and the server's idempotency keys.

/** Lowercase letters and digits only: "It’s" and "its" compare equal. */
export function normaliseHighlight(text: string): string {
  return text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

/** Title for the idempotency key: keeps the subtitle so "Mistborn: A" and "Mistborn: B" differ. */
export function normaliseTitleForId(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Title for finding a possible duplicate: drops the subtitle, punctuation and a leading "the". */
export function normaliseTitleForMatch(title: string): string {
  return normaliseTitleForId(title.split(":")[0]).replace(/^the /, "");
}

/** Title to search Open Library with: the part before a subtitle, original spelling. */
export function cleanSearchTitle(title: string): string {
  const main = title.split(":")[0].trim();
  return main || title.trim();
}

/** The external id a Lithium book gets in user_books.external_id. */
export function lithiumExternalId(title: string): string {
  return `lithium:${normaliseTitleForId(title)}`;
}
