import { STATUS_LABELS, type ReadingStatus } from "@/lib/books/status";

// Each status gets its own soft colour; text stays dark ink for AA contrast.
const STYLES: Record<ReadingStatus, string> = {
  want_to_read: "bg-cream border-line",
  currently_reading: "bg-sage-soft border-sage/40",
  read: "bg-[#F1E6DA] border-brown/30",
  dnf: "bg-[#EEEAE4] border-line",
};

export function StatusBadge({ status }: { status: ReadingStatus }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium text-ink ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
