// ISBN helpers (BLUEPRINT section 6.1: identify books by ISBN-13, so ISBN-10
// values are converted to ISBN-13 before comparing).

/** Removes spaces and hyphens and upper-cases a trailing x. "0-306-40615-x" -> "030640615X". */
export function cleanIsbn(input: string): string {
  return input.replace(/[\s-]/g, "").toUpperCase();
}

export function isValidIsbn10(value: string): boolean {
  if (!/^[0-9]{9}[0-9X]$/.test(value)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const digit = value[i] === "X" ? 10 : Number(value[i]);
    sum += digit * (10 - i);
  }
  return sum % 11 === 0;
}

export function isValidIsbn13(value: string): boolean {
  if (!/^[0-9]{13}$/.test(value)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(value[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10 === Number(value[12]);
}

/** Converts a valid ISBN-10 to its ISBN-13 form, or returns null. */
export function isbn10To13(isbn10: string): string | null {
  if (!isValidIsbn10(isbn10)) return null;
  const body = `978${isbn10.slice(0, 9)}`;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  return `${body}${(10 - (sum % 10)) % 10}`;
}

/** Accepts either an ISBN-10 or ISBN-13 (any punctuation) and returns a valid ISBN-13, or null. */
export function toIsbn13(input: string): string | null {
  const cleaned = cleanIsbn(input);
  if (isValidIsbn13(cleaned)) return cleaned;
  return isbn10To13(cleaned);
}

/** True if a search box entry looks like an ISBN rather than a title or author. */
export function looksLikeIsbn(input: string): boolean {
  const cleaned = cleanIsbn(input);
  return /^[0-9]{9}[0-9X]$/.test(cleaned) || /^[0-9]{13}$/.test(cleaned);
}
