"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

type Chip = { label: string; href: string; active: boolean };

// A filter as a row of chips (status on Library, year on Bookshelf). It scrolls sideways (no visible
// scrollbar) and, on load, brings the active chip into view so "DNF" isn't
// hidden off-screen on a phone. The chips are plain links, so the filter lives
// in the URL like before.
export function StatusChips({ chips, label = "Filter by status" }: { chips: Chip[]; label?: string }) {
  const row = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = row.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) return;
    // Scroll the row itself, not the page.
    const target = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    nav.scrollLeft = Math.max(0, target);
  }, [chips]);

  return (
    <nav ref={row} aria-label={label} className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:-mx-0 md:px-0">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          aria-current={chip.active ? "page" : undefined}
          className={`flex min-h-11 shrink-0 items-center rounded-full border px-[18px] text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown ${
            chip.active ? "border-sage-deep bg-sage-deep text-white" : "border-line bg-surface text-ink hover:border-sage"
          }`}
        >
          {chip.label}
        </Link>
      ))}
    </nav>
  );
}
