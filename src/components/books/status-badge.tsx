import { STATUS_LABELS, type ReadingStatus } from "@/lib/books/status";

// Each status gets its own soft colour; text stays dark ink for AA contrast.
const STYLES: Record<ReadingStatus, string> = {
  want_to_read: "bg-cream border-line",
  currently_reading: "bg-sage-soft border-sage/40",
  read: "bg-[#F1E6DA] border-brown/30",
  dnf: "bg-[#EEEAE4] border-line",
};

// `detail` is extra text after the label (for example "63%"). A long badge wraps
// onto a second line inside a softly rounded shape instead of overflowing.
export function StatusBadge({ status, detail }: { status: ReadingStatus; detail?: string }) {
  return (
    <span className={`inline-block rounded-2xl border px-2.5 py-0.5 text-xs leading-snug font-medium text-ink ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
      {detail ? ` · ${detail}` : ""}
    </span>
  );
}
