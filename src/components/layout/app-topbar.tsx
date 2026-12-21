import Link from "next/link";
import { Suspense } from "react";
import { LogoIcon } from "@/components/ui/logo";
import { AccountMenu, AccountSkeleton } from "./account";

// Top row on phones (below 768px): logo on the left, account button on the
// right. From 768px the sidebar takes over, so this row is hidden.
export function AppTopbar() {
  return (
    <header className="flex items-center justify-between px-5 py-3.5 md:hidden">
      <Link
        href="/home"
        aria-label="Ur Book Be, home"
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        <LogoIcon className="h-9 w-auto" />
      </Link>
      <Suspense fallback={<AccountSkeleton />}>
        <AccountMenu />
      </Suspense>
    </header>
  );
}
