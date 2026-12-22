import { normaliseHighlight } from "./normalise";
import type { BookLink, ExportBook, LibakBook } from "./types";

// The export ZIP has titles, the .libak has progress, and the only thing they
// share is highlight text. A link is therefore evidence, not certainty:
//   strong = at least 2 shared highlights, or 1 shared highlight of 25+ letters
//   weak   = 1 short shared highlight (the reader must confirm it)
// Ambiguity means no link: nothing is guessed.

const LONG_HIGHLIGHT = 25;

type Evidence = { shared: number; longest: number };

function evidence(a: Set<string>, b: Set<string>): Evidence {
  let shared = 0;
  let longest = 0;
  for (const t of a) if (b.has(t)) {
    shared++;
    longest = Math.max(longest, t.length);
  }
  return { shared, longest };
}

const levelOf = (e: Evidence): "strong" | "weak" | null =>
  e.shared === 0 ? null : e.shared >= 2 || e.longest >= LONG_HIGHLIGHT ? "strong" : "weak";

/** Returns, for each export book index, its link (if any). */
export function linkBooks(exportBooks: ExportBook[], libakBooks: LibakBook[]): Map<number, BookLink> {
  const exportSets = exportBooks.map((b) => new Set(b.highlights.map((h) => normaliseHighlight(h.text)).filter(Boolean)));

  // Pick at most one export book for each backup book.
  const picks: { exportIndex: number; link: BookLink }[] = [];
  for (const lb of libakBooks) {
    const set = new Set(lb.highlightTexts.map(normaliseHighlight).filter(Boolean));
    if (set.size === 0) continue;
    const strong: { i: number; e: Evidence }[] = [];
    const weak: { i: number; e: Evidence }[] = [];
    exportSets.forEach((es, i) => {
      const e = evidence(set, es);
      const level = levelOf(e);
      if (level === "strong") strong.push({ i, e });
      else if (level === "weak") weak.push({ i, e });
    });
    // One clear strong candidate wins over stray weak ones (a common word like
    // "on" matches many books); otherwise exactly one weak candidate; else none.
    const only = strong.length === 1 ? { c: strong[0], level: "strong" as const } : strong.length === 0 && weak.length === 1 ? { c: weak[0], level: "weak" as const } : null;
    if (only) picks.push({ exportIndex: only.c.i, link: { level: only.level, libak: lb, sharedHighlights: only.c.e.shared } });
  }

  // An export book claimed by two backup books is ambiguous: drop both.
  const claims = new Map<number, number>();
  for (const p of picks) claims.set(p.exportIndex, (claims.get(p.exportIndex) ?? 0) + 1);
  const result = new Map<number, BookLink>();
  for (const p of picks) if (claims.get(p.exportIndex) === 1) result.set(p.exportIndex, p.link);
  return result;
}

export type Status = "want_to_read" | "currently_reading" | "read" | "dnf";

/** Status suggestion from reading progress (only used for strong links). */
export function suggestStatus(progress: number): Status {
  if (progress >= 1) return "read";
  if (progress > 0) return "currently_reading";
  return "want_to_read";
}

export const progressPercent = (progress: number): number => Math.min(100, Math.max(0, Math.round(progress * 100)));
