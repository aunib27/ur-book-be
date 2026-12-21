import { z } from "zod";

// Limits match the CHECK on user_books.page_count_override (1 to 99999).
export const pageCountSchema = z.object({
  userBookId: z.uuid("That book couldn't be found."),
  // Empty means "use Open Library's number".
  pageCount: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!/^[0-9]+$/.test(v) || n < 1 || n > 99999) {
        ctx.addIssue({ code: "custom", message: "Enter a whole number of pages from 1 to 99999, or leave it empty." });
        return z.NEVER;
      }
      return n;
    }),
});
