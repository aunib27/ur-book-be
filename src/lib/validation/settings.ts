import { z } from "zod";
import { isValidTimeZone } from "@/lib/utils/dates";

// Zod schema for the Settings form. Limits match the database CHECKs on `profiles`.
export const settingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(50, "Keep your name to 50 characters or fewer.")
    .transform((v) => (v === "" ? null : v)),
  timezone: z
    .string()
    .trim()
    .min(1, "Choose your timezone.")
    .refine(isValidTimeZone, "That timezone isn't recognised. Choose one from the list."),
});
