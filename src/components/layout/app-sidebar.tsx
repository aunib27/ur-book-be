import Link from "next/link";
import { Suspense } from "react";
import { Logo, LogoIcon } from "@/components/ui/logo";
import { AccountBlock, AccountSkeleton } from "./account";
import { SideNav } from "./app-nav";
import { SideNavView } from "./nav-views";
import { NavIcon } from "./nav-items";

// Left sidebar from 768px up: a narrow icon rail (88px) from 768px to 1023px,
// the full 248px sidebar from 1024px. Phones use the bottom bar instead.
export function AppSidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-22 shrink-0 flex-col self-start overflow-y-auto border-r border-line bg-surface px-2 py-5 md:flex lg:w-62 lg:px-4 lg:py-6">
      <Link
        href="/home"
        aria-label="Ur Book Be, home"
        className="mb-4 inline-flex min-h-11 min-w-11 items-center justify-center rounded-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown lg:mb-5 lg:justify-start lg:px-2"
      >
        <LogoIcon className="h-9 w-auto lg:hidden" />
        <Logo className="hidden h-[30px] w-auto lg:block" />
      </Link>

      <Link
        href="/library/add"
        className="mx-auto mb-4 flex size-12 items-center justify-center gap-1.5 rounded-full bg-sage-deep font-semibold text-surface transition-colors hover:bg-sage-deeper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown lg:mx-0 lg:mb-5 lg:h-12 lg:w-full lg:text-base"
      >
        <NavIcon size={20}>
          <path d="M12 5v14M5 12h14" />
        </NavIcon>
        <span className="sr-only lg:not-sr-only">Add a book</span>
      </Link>

      <Suspense fallback={<SideNavView pathname={null} />}>
        <SideNav />
      </Suspense>

      <Suspense fallback={<div className="mt-auto flex justify-center border-t border-line pt-3 lg:justify-start lg:px-2"><AccountSkeleton /></div>}>
        <AccountBlock />
      </Suspense>
    </aside>
  );
}
