// Dates are local calendar dates (CLAUDE.md "Domain rules"): the `date` columns
// hold "YYYY-MM-DD" in the USER's timezone (profile.timezone), so a book
// finished at 11 pm in Dhaka counts for that day, not the next UTC day.

/** Today's calendar date ("YYYY-MM-DD") in the given IANA timezone. Falls back to UTC if it is invalid. */
export function todayIn(timeZone: string | null | undefined, now: Date = new Date()): string {
  const format = (tz: string) =>
    // The "en-CA" locale formats dates as YYYY-MM-DD.
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  try {
    return format(timeZone || "UTC");
  } catch {
    return format("UTC");
  }
}

/** The current hour (0-23) in the given IANA timezone. Falls back to UTC if it is invalid. */
export function hourIn(timeZone: string | null | undefined, now: Date = new Date()): number {
  const format = (tz: string) =>
    Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(now));
  try {
    return format(timeZone || "UTC");
  } catch {
    return format("UTC");
  }
}

/** True if the browser/server runtime recognises this IANA timezone name (e.g. "Asia/Dhaka"). */
export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Every timezone the runtime knows, A-Z, always including UTC. */
export function listTimeZones(): string[] {
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return zones.includes("UTC") ? zones : ["UTC", ...zones];
}

/** True for a real calendar date written as YYYY-MM-DD (rejects 2026-02-30). */
export function isValidDateString(value: string): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** "2026-02-01" -> "1 Feb 2026" (no timezone maths: it is already a calendar date). */
export function formatDateString(value: string): string {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });
}

/** What changes when a book moves to a new status (BLUEPRINT M7: marking Read sets finished_at). */
export function datesForStatus(
  status: "want_to_read" | "currently_reading" | "read" | "dnf",
  current: { started_at: string | null; finished_at: string | null },
  today: string,
): { started_at: string | null; finished_at: string | null } {
  switch (status) {
    case "currently_reading":
      return { started_at: current.started_at ?? today, finished_at: null };
    case "read":
    case "dnf": {
      // finished_at means "the day I stopped reading" for both (BLUEPRINT 1.2 #3).
      // It must never be earlier than started_at (database CHECK).
      const finished = current.finished_at ?? today;
      return {
        started_at: current.started_at,
        finished_at: current.started_at && finished < current.started_at ? current.started_at : finished,
      };
    }
    case "want_to_read":
      return { started_at: current.started_at, finished_at: null };
  }
}
