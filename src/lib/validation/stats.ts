import { z } from "zod";

// URL parameters of the statistics page: ?year=2025&month=2026-03.
// Anything odd falls back to the default (the current year / month).

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);

export const statsParamsSchema = z.object({
  year: z.preprocess(first, z.coerce.number().int().min(1900).max(2200).nullable().catch(null)).default(null),
  month: z.preprocess(first, z.string().regex(/^(19|2[01])\d{2}-(0[1-9]|1[0-2])$/).nullable().catch(null)).default(null),
});

export function parseStatsParams(searchParams: Record<string, string | string[] | undefined>) {
  const cleaned = Object.fromEntries(Object.entries(searchParams).filter(([, v]) => v !== "" && v !== undefined));
  return statsParamsSchema.parse(cleaned);
}
