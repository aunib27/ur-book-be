"use client";

import { useState } from "react";

type BookCoverProps = {
  title: string;
  author?: string;
  coverUrl: string | null;
  className?: string;
};

// Warm, muted spine colours for the typographic placeholder (all keep the
// dark ink text readable). The colour is picked from the title so the same
// book always gets the same cover.
const PLACEHOLDER_COLOURS = ["#E8DCC6", "#D9E3D6", "#EAD7C9", "#DCD6E6", "#E6E2C8", "#D3E0E0"];

function colourFor(title: string) {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PLACEHOLDER_COLOURS[hash % PLACEHOLDER_COLOURS.length];
}

// A 2:3 book cover. Shows the image when there is one and it loads; otherwise
// (no cover, or Open Library answers 404) a typographic placeholder. The
// placeholder's text and padding scale with the cover's own width (container
// query units) so small covers don't clip words; from ~100px up it is unchanged.
// A plain <img> is used on purpose: covers come from Open Library, and
// next/image would need extra config for that host.
export function BookCover({ title, author, coverUrl, className = "" }: BookCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = coverUrl !== null && failedUrl !== coverUrl;

  return (
    <div
      className={`@container relative aspect-[2/3] overflow-hidden rounded-[6px] border border-line bg-cream shadow-soft ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl}
          alt={`Cover of ${title}`}
          loading="lazy"
          onError={() => setFailedUrl(coverUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={`${title}${author ? ` by ${author}` : ""} (no cover available)`}
          className="flex h-full w-full flex-col justify-between gap-1 p-[clamp(6px,10cqw,10px)] text-ink"
          style={{ backgroundColor: colourFor(title) }}
        >
          <span className="line-clamp-4 font-serif text-[clamp(10px,14.5cqw,14px)] font-semibold leading-tight wrap-anywhere">{title}</span>
          {author && <span className="line-clamp-2 text-[clamp(9px,11.5cqw,11px)] leading-tight text-ink/75 wrap-anywhere">{author}</span>}
        </div>
      )}
    </div>
  );
}
