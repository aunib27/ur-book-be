import "server-only";
import { olFetchJson } from "./client";
import { isEditionKey, isWorkKey } from "./keys";

// Reads the "subjects" Open Library lists for a book (used only to guess a genre).
// Best effort: any failure means "no subjects", never an error for the user.

/** Subjects of a work, or of the work an edition belongs to. Empty if unknown. */
export async function fetchSubjects(keys: { workKey: string | null; editionKey: string | null }): Promise<string[]> {
  try {
    let workKey = keys.workKey && isWorkKey(keys.workKey) ? keys.workKey : null;
    if (!workKey && keys.editionKey && isEditionKey(keys.editionKey)) {
      const edition = await olFetchJson<{ works?: { key?: unknown }[] }>(`${keys.editionKey}.json`);
      const candidate = edition.works?.[0]?.key;
      if (typeof candidate === "string" && isWorkKey(candidate)) workKey = candidate;
    }
    if (!workKey) return [];
    const work = await olFetchJson<{ subjects?: unknown }>(`${workKey}.json`);
    return Array.isArray(work.subjects) ? work.subjects.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}
