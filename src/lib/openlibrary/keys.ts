// Open Library identifiers. They arrive from the browser, so they are checked
// strictly before being used in a URL or a database filter.

export const EDITION_KEY_PATTERN = /^\/books\/OL[0-9]+M$/;
export const WORK_KEY_PATTERN = /^\/works\/OL[0-9]+W$/;

export const isEditionKey = (key: string) => EDITION_KEY_PATTERN.test(key);
export const isWorkKey = (key: string) => WORK_KEY_PATTERN.test(key);
export const isOpenLibraryKey = (key: string) => isEditionKey(key) || isWorkKey(key);

/** "/books/OL123M" -> "OL123M" */
export const olidOf = (key: string) => key.split("/").pop() ?? key;

/**
 * Cover image for an Open Library cover id. `default=false` makes Open Library
 * answer 404 for a missing cover instead of a blank picture, so the app can
 * show its own placeholder.
 */
export const coverUrlFromId = (coverId: number) =>
  `https://covers.openlibrary.org/b/id/${coverId}-M.jpg?default=false`;
