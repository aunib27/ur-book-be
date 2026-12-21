// Tiny CSV writer (RFC 4180) for the "Export my data" download.

/** UTF-8 byte-order mark: makes Excel read the file as UTF-8 (Bangla, accents, emoji). */
export const UTF8_BOM = "\uFEFF";

/**
 * Makes one value safe to put in a CSV cell.
 * - Cells that start with = + - @ (or tab / carriage return) could be run as a
 *   formula by Excel or Sheets ("CSV injection"), so we prefix an apostrophe.
 * - Cells with commas, quotes or line breaks are wrapped in quotes.
 */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  // Real numbers (like 4 or 12.5) are not text a user typed, so leave negatives alone.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Builds a whole CSV document: header row, then data rows. Lines end in CRLF. */
export function toCsv(header: readonly string[], rows: readonly (string | number | null | undefined)[][]): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(","));
  return UTF8_BOM + lines.join("\r\n") + "\r\n";
}
