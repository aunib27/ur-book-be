import type { ReactNode } from "react";

// The five main places (BLUEPRINT section 8: at most 5 items). The icons come
// from the design reference (docs/design/app-reference); they are decorative
// because every item also shows its name.

const ICON = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
  focusable: false as const,
};

export function NavIcon({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg {...ICON} width={size} height={size}>
      {children}
    </svg>
  );
}

export type NavItem = {
  href: string;
  /** Full name (desktop sidebar). */
  label: string;
  /** Shorter name where space is tight (bottom bar and tablet rail). */
  short?: string;
  match: (pathname: string) => boolean;
  icon: ReactNode;
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/home",
    label: "Home",
    match: (p) => p === "/home",
    icon: <path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z" />,
  },
  {
    href: "/library",
    label: "Library",
    match: (p) => p.startsWith("/library"),
    icon: <path d="M5 4h3v16H5zM10 4h3v16h-3zM15.5 5.2l2.9-.8 3 14.8-2.9.8z" />,
  },
  {
    href: "/bookshelf",
    label: "Bookshelf",
    match: (p) => p === "/bookshelf",
    icon: <path d="M3 20h18M6 20v-9M10 20V6M14 20v-7M18 20v-5" />,
  },
  {
    href: "/statistics",
    label: "Statistics",
    short: "Stats",
    match: (p) => p === "/statistics",
    icon: <path d="M5 20v-6M11 20V5M17 20v-9M3 20h18" />,
  },
  {
    href: "/settings",
    label: "Settings",
    match: (p) => p === "/settings",
    icon: (
      <>
        <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
        <circle cx="16" cy="7" r="2.4" />
        <circle cx="8" cy="17" r="2.4" />
      </>
    ),
  },
];
