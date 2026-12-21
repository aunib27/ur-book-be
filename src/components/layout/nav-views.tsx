import Link from "next/link";
import { NAV_ITEMS, NavIcon } from "./nav-items";

// Main navigation. Two versions of the same five links; only one is on screen
// at any width, so assistive technology sees a single "Main" navigation:
//  - BottomNavView: below 768px, fixed to the bottom of the screen.
//  - SideNavView: 768px and up, inside the sidebar (a narrow icon rail up to
//    1023px, the full sidebar from 1024px).
// They only draw; app-nav.tsx adds the current page. With pathname = null no
// link is highlighted (shown while the page address streams in).

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

export function BottomNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex px-1.5">
        {NAV_ITEMS.map((item) => {
          const active = pathname !== null && item.match(pathname);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-[72px] flex-col items-center justify-center gap-0.5 rounded-input text-xs ${focusRing} ${
                  active ? "font-semibold text-ink" : "font-medium text-muted hover:text-ink"
                }`}
              >
                <span
                  className={`flex h-[30px] w-[58px] items-center justify-center rounded-full ${
                    active ? "bg-sage-soft text-sage-deeper" : ""
                  }`}
                >
                  <NavIcon>{item.icon}</NavIcon>
                </span>
                {item.short ?? item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SideNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-1.5">
        {NAV_ITEMS.map((item) => {
          const active = pathname !== null && item.match(pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs lg:h-12 lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-base ${focusRing} ${
                  active ? "bg-sage-soft font-semibold text-ink" : "font-medium text-muted hover:bg-cream hover:text-ink"
                }`}
              >
                <span className={active ? "text-sage-deeper" : ""}>
                  <NavIcon>{item.icon}</NavIcon>
                </span>
                {item.short ? (
                  <>
                    <span className="lg:hidden">{item.short}</span>
                    <span className="hidden lg:inline">{item.label}</span>
                  </>
                ) : (
                  item.label
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
