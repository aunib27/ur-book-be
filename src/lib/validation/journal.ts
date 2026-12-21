import { z } from "zod";
import { isValidDateString } from "@/lib/utils/dates";

// Zod schemas for the journal forms. Limits match the database CHECKs on user_books.

const optionalDate = (label: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      if (!isValidDateString(v)) {
        ctx.addIssue({ code: "custom", message: `${label} isn't a valid date.` });
        return z.NEVER;
      }
      return v;
    });

export const journalSchema = z
  .object({
    userBookId: z.uuid("That book couldn't be found."),
    rating: z
      .string()
      .trim()
      .transform((v, ctx) => {
        if (v === "") return null;
        const n = Number(v);
        if (!Number.isInteger(n) || n < 1 || n > 5) {
          ctx.addIssue({ code: "custom", message: "Choose a rating from 1 to 5 stars." });
          return z.NEVER;
        }
        return n;
      }),
    reaction: z
      .string()
      .trim()
      .max(200, "Keep your reaction to 200 characters or fewer.")
      .transform((v) => (v === "" ? null : v)),
    review: z
      .string()
      // Browsers send line breaks as \r\n in forms; store plain \n.
      .transform((v) => v.replace(/\r\n?/g, "\n"))
      .pipe(z.string().trim()
      .max(20000, "Keep your review to 20,000 characters or fewer.")
      .transform((v) => (v === "" ? null : v))),
    startedAt: optionalDate("The start date"),
    finishedAt: optionalDate("The finish date"),
  })
  .refine((d) => !d.startedAt || !d.finishedAt || d.finishedAt >= d.startedAt, {
    path: ["finishedAt"],
    message: "The finish date can't be before the start date.",
  });

export const progressSchema = z.object({
  userBookId: z.uuid("That book couldn't be found."),
  page: z
    .string()
    .trim()
    .min(1, "Enter the page you're on.")
    .regex(/^[0-9]+$/, "Enter a whole number, like 120.")
    .transform(Number)
    .pipe(z.number().int().max(99999, "That page number is too large.")),
});
