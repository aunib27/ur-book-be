import { z } from "zod";
import { isValidTimeZone } from "@/lib/utils/dates";

// Zod schema for the Settings form. Limits match the database CHECKs on `profiles`.
export const settingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(50, "Keep your name to 50 characters or fewer.")
    .transform((v) => (v === "" ? null : v)),
  // Books per year; blank means "no goal".
  yearlyGoal: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!/^[0-9]+$/.test(v) || n < 1 || n > 1000) {
        ctx.addIssue({ code: "custom", message: "Enter a whole number from 1 to 1000, or leave it empty." });
        return z.NEVER;
      }
      return n;
    }),
  timezone: z
    .string()
    .trim()
    .min(1, "Choose your timezone.")
    .refine(isValidTimeZone, "That timezone isn't recognised. Choose one from the list."),
});
