import { z } from "zod";
import { READING_STATUSES } from "@/lib/books/status";

// Zod schema for the manual add / edit book forms. Limits match the database
// CHECK constraints on `books` (the database stays the last line of defence).

const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(max, tooLong)
    .transform((v) => (v === "" ? null : v));

const optionalInt = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!/^[0-9]+$/.test(v) || !Number.isInteger(n) || n < min || n > max) {
        ctx.addIssue({ code: "custom", message: `${label} must be a whole number from ${min} to ${max}.` });
        return z.NEVER;
      }
      return n;
    });

/** "A. One, B. Two" -> ["A. One", "B. Two"] (commas or new lines; blanks and duplicates dropped; max 50). */
export function parseAuthors(value: string): string[] {
  const names = value
    .split(/[,\n]/)
    .map((n) => n.trim())
    .filter((n) => n !== "");
  return [...new Set(names)];
}

export const bookDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter the book's title.")
    .max(500, "Keep the title to 500 characters or fewer."),
  subtitle: optionalText(500, "Keep the subtitle to 500 characters or fewer."),
  authors: z
    .string()
    .transform(parseAuthors)
    .pipe(
      z
        .array(z.string().max(200, "Each author name must be 200 characters or fewer."))
        .max(50, "That's too many authors (50 at most)."),
    ),
  pageCount: optionalInt("Pages", 1, 99999),
  publicationYear: optionalInt("Year", 0, 2100),
  coverUrl: z
    .string()
    .trim()
    .max(2000, "That web address is too long.")
    .transform((v, ctx) => {
      if (v === "") return null;
      try {
        const url = new URL(v);
        if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
      } catch {
        // fall through to the error below
      }
      ctx.addIssue({ code: "custom", message: "Enter a web address starting with http:// or https://." });
      return z.NEVER;
    }),
  description: z
    .string()
    // Browsers send line breaks as \r\n in forms; store plain \n.
    .transform((v) => v.replace(/\r\n?/g, "\n"))
    .pipe(optionalText(20000, "Keep the description to 20,000 characters or fewer.")),
});

export type BookDetails = z.infer<typeof bookDetailsSchema>;

export const manualAddSchema = bookDetailsSchema.extend({
  status: z.enum(READING_STATUSES, "Choose a reading status."),
});

export const editBookSchema = bookDetailsSchema.extend({
  userBookId: z.uuid("That book couldn't be found."),
});
