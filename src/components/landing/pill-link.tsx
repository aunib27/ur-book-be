import Link from "next/link";
import type { ReactNode } from "react";

// The rounded button-links used on the landing page. They are real links
// (not buttons) because they go to another page. Every size is at least 44px
// high so they are easy to tap.

const VARIANTS = {
  // Cream text on the deeper sage: 4.6:1 (hover 6.5:1).
  primary:
    "bg-sage-deep text-surface hover:bg-sage-deeper hover:text-surface focus-visible:outline-brown",
  secondary:
    "border border-line bg-surface text-ink hover:bg-sand hover:text-ink focus-visible:outline-brown",
  // On the sage band the focus ring must be light to stay visible.
  onSage: "bg-surface text-ink hover:bg-sand hover:text-ink focus-visible:outline-surface",
} as const;

const SIZES = {
  md: "px-5 py-3 text-base",
  lg: "px-7 py-4 text-[17px]",
} as const;

export function PillLink({
  href,
  variant = "primary",
  size = "lg",
  children,
}: {
  href: string;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center rounded-full font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-3 ${SIZES[size]} ${VARIANTS[variant]}`}
    >
      {children}
    </Link>
  );
}
