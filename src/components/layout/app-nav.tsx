"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Main navigation (BLUEPRINT section 8: at most 5 items, bottom bar on mobile,
// "Add book" one tap away). Statistics joins when it is built.
const ITEMS = [
  { href: "/home", label: "Home", match: (p: string) => p === "/home" },
  { href: "/library", label: "Library", match: (p: string) => p === "/library" || /^\/library\/(?!add)/.test(p) },
  { href: "/bookshelf", label: "Bookshelf", match: (p: string) => p === "/bookshelf" },
  { href: "/library/add", label: "Add book", short: "Add", match: (p: string) => p.startsWith("/library/add") },
  { href: "/settings", label: "Settings", match: (p: string) => p === "/settings" },
];

export function AppNav({ variant }: { variant: "top" | "bottom" }) {
  const pathname = usePathname();
  const top = variant === "top";

  return (
    <nav
      aria-label="Main"
      className={
        top
          ? "hidden items-center gap-1 sm:flex"
          : "fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
      }
    >
      <ul className={top ? "flex items-center gap-1" : "grid grid-cols-5"}>
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block text-center text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown ${
                  top ? "rounded-input px-3 py-2" : "px-2 py-3.5"
                } ${active ? "bg-sage-soft text-ink" : "text-muted hover:text-ink"}`}
              >
                {top ? item.label : ("short" in item ? item.short : item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
