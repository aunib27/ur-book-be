import { z } from "zod";

// Zod schemas for quotes, tags and genre (BLUEPRINT M9). Limits match the
// database CHECKs on `quotes` and `tags`.

const newlines = (v: string) => v.replace(/\r\n?/g, "\n"); // browsers send \r\n in forms

const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .transform(newlines)
    .pipe(z.string().trim().max(max, tooLong))
    .transform((v) => (v === "" ? null : v));

const quoteFields = {
  quoteText: z
    .string()
    .transform(newlines)
    .pipe(
      z
        .string()
        .trim()
        .min(1, "Type or paste the quote.")
        .max(5000, "Keep the quote to 5,000 characters or fewer."),
    ),
  pageNumber: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!/^[0-9]+$/.test(v) || n < 1 || n > 99999) {
        ctx.addIssue({ code: "custom", message: "The page must be a whole number from 1 to 99999." });
        return z.NEVER;
      }
      return n;
    }),
  note: optionalText(5000, "Keep the note to 5,000 characters or fewer."),
};

export const addQuoteSchema = z.object({ userBookId: z.uuid("That book couldn't be found."), ...quoteFields });
export const updateQuoteSchema = z.object({ quoteId: z.uuid("That quote couldn't be found."), ...quoteFields });

/** "  Sci   fi " -> "Sci fi"; 1-40 characters. */
export const tagNameSchema = z
  .string()
  .transform((v) => v.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Type a tag name.")
      .max(40, "Keep tag names to 40 characters or fewer."),
  );

export const genreIdSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const n = Number(v);
    if (!/^[0-9]+$/.test(v) || n < 1 || n > 32767) {
      ctx.addIssue({ code: "custom", message: "Choose a genre from the list." });
      return z.NEVER;
    }
    return n;
  });
