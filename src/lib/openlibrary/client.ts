import "server-only";
import { OpenLibraryError } from "./types";

// The only place that talks to Open Library, and only ever from the server
// (CLAUDE.md architecture rules). It sends a descriptive User-Agent as Open
// Library asks, and gives up after a few seconds so a slow Open Library can't
// hang our pages.

const BASE_URL = "https://openlibrary.org";
const TIMEOUT_MS = 8000;

function userAgent() {
  const contact = process.env.OPENLIBRARY_CONTACT_EMAIL;
  return `Ur_book_Be/0.1 (personal reading journal${contact ? `; contact: ${contact}` : ""})`;
}

/** GETs a JSON document from Open Library. `path` must start with "/". */
export async function olFetchJson<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { "User-Agent": userAgent(), Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new OpenLibraryError(timedOut ? "timeout" : "unavailable");
  }

  if (response.status === 404) throw new OpenLibraryError("not_found");
  if (!response.ok) throw new OpenLibraryError("unavailable", `HTTP ${response.status}`);

  try {
    return (await response.json()) as T;
  } catch {
    throw new OpenLibraryError("unavailable", "invalid JSON");
  }
}
