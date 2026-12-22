import { ImportError, LIMITS, type Bookmark, type ExportBook, type Highlight } from "./types";
import { listZip } from "./zip";

// Reads the HTML files inside a Lithium export ZIP. The HTML is only ever
// scanned for text; it is never inserted into a page. Lithium's markup is
// slightly broken (<h2>...</h1>), so a forgiving scan is used instead of a DOM.

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

function textOf(fragment: string): string {
  return decodeEntities(fragment.replace(/<[^>]*>/g, "")).replace(/\r/g, "").trim();
}

function divText(block: string, cls: string): string {
  const m = new RegExp(`<div[^>]*class=['"][^'"]*\\b${cls}\\b[^'"]*['"][^>]*>([\\s\\S]*?)</div>`, "i").exec(block);
  return m ? textOf(m[1]) : "";
}

/** Parses one export HTML file. Returns null when it has no title. */
export function parseExportHtml(html: string, fileName?: string): ExportBook | null {
  const body = html.replace(/<style[\s\S]*?<\/style>/gi, "");
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(body);
  const fromName = fileName?.replace(/^.*\//, "").replace(/\.html?$/i, "").trim();
  const title = (h1 ? textOf(h1[1]) : "") || fromName || "";
  if (!title) return null;

  const highlights: Highlight[] = [];
  const annotation = /<div[^>]*class=['"]annotation['"][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
  for (let m = annotation.exec(body); m; m = annotation.exec(body)) {
    const text = divText(m[1] + "</div>", "highlight");
    if (text) highlights.push({ text, section: divText(m[1] + "</div>", "title"), note: divText(m[1] + "</div>", "note") });
  }

  const bookmarks: Bookmark[] = [];
  const afterBookmarks = body.split(/<h2[^>]*>\s*Bookmarks\s*<\/h[12]>/i)[1] ?? "";
  const item = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  for (let m = item.exec(afterBookmarks); m; m = item.exec(afterBookmarks)) {
    const label = divText(m[1], "bookmark-title");
    if (label) bookmarks.push({ label, location: divText(m[1], "bookmark-content") || null });
  }
  return { title, highlights, bookmarks };
}

/** Reads every book from an export ZIP. Duplicate titles become "title #2" and are reported. */
export async function readExportZip(bytes: Uint8Array): Promise<{ books: ExportBook[]; renamed: string[] }> {
  const entries = listZip(bytes).filter((e) => /\.html?$/i.test(e.name) && !e.name.startsWith("__MACOSX/"));
  if (entries.length === 0) {
    throw new ImportError("empty_export", "No books were found in this ZIP. Use Lithium: Library, select all, Export data.");
  }
  if (entries.length > LIMITS.books) throw new ImportError("too_many", `This export has more than ${LIMITS.books} books.`);

  const decoder = new TextDecoder("utf-8");
  const books: ExportBook[] = [];
  const seen = new Map<string, number>();
  const renamed: string[] = [];
  let highlightTotal = 0;
  for (const entry of entries) {
    const book = parseExportHtml(decoder.decode(await entry.read()), entry.name);
    if (!book) continue;
    highlightTotal += book.highlights.length;
    if (highlightTotal > LIMITS.highlights) throw new ImportError("too_many", `This export has more than ${LIMITS.highlights.toLocaleString("en-GB")} highlights.`);
    const key = book.title.toLowerCase();
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    if (n > 1) {
      renamed.push(book.title);
      book.title = `${book.title} #${n}`;
    }
    books.push(book);
  }
  if (books.length === 0) throw new ImportError("empty_export", "No books were found in this ZIP. Use Lithium: Library, select all, Export data.");
  return { books, renamed };
}
