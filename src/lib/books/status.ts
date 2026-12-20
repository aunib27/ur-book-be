import type { Database } from "@/types/database";

// The four reading statuses (CLAUDE.md "Domain rules") and their labels.
export type ReadingStatus = Database["public"]["Enums"]["reading_status"];

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  want_to_read: "Want to Read",
  currently_reading: "Currently Reading",
  read: "Read",
  dnf: "DNF",
};

// Order shown in menus.
export const READING_STATUSES = ["want_to_read", "currently_reading", "read", "dnf"] as const satisfies readonly ReadingStatus[];
