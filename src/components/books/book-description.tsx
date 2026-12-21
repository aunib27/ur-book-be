"use client";

import { useState } from "react";

// A long description starts folded to a few lines, with a Read more button.
// The text is already plain (see cleanDescription) and is printed as text,
// never as HTML. Paragraphs are split on blank lines.

const LONG_TEXT = 600; // characters
const LONG_PARAGRAPHS = 4;

export function BookDescription({ text }: { text: string }) {
  const paragraphs = text.split(/\n{2,}/).filter(Boolean);
  const isLong = text.length > LONG_TEXT || paragraphs.length > LONG_PARAGRAPHS;
  const [open, setOpen] = useState(false);
  const folded = isLong && !open;

  return (
    <div>
      <div id="book-description-text" className={`space-y-3 ${folded ? "line-clamp-6" : ""}`}>
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="max-w-prose leading-7 wrap-anywhere whitespace-pre-line text-ink">
            {paragraph}
          </p>
        ))}
      </div>
      {isLong && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls="book-description-text"
          onClick={() => setOpen((value) => !value)}
          className="mt-2 inline-flex min-h-11 items-center rounded-input px-1 text-sm font-medium text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
