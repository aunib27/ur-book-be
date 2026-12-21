import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader, AppHeaderFallback } from "@/components/layout/app-header";

// Signed-in pages are private: ask search engines not to index them.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Frame for every signed-in page (BLUEPRINT section 7.1, the (app) area).
// The header reads the session, so it streams in behind Suspense and the rest
// of the page doesn't wait for it. The proxy keeps signed-out visitors out,
// and each page re-checks the user itself.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      {/* First Tab stop: lets keyboard and screen-reader users jump past the navigation. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-input focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        Skip to main content
      </a>
      <Suspense fallback={<AppHeaderFallback />}>
        <AppHeader />
      </Suspense>
      <main id="main-content" tabIndex={-1} className="mx-auto focus:outline-none w-full max-w-5xl flex-1 px-5 pt-8 pb-24 sm:px-8 sm:py-12">{children}</main>
    </div>
  );
}
