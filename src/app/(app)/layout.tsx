import type { Metadata } from "next";
import { Suspense } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { BottomNav } from "@/components/layout/app-nav";
import { BottomNavView } from "@/components/layout/nav-views";

// Signed-in pages are private: ask search engines not to index them.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Frame for every signed-in page (BLUEPRINT section 7.1, the (app) area):
//  - below 768px: top row (logo, account button) + bottom navigation bar,
//  - 768px to 1023px: icon rail on the left,
//  - 1024px and up: full sidebar on the left, content centred (max 1100px).
// The account parts read the session, so they stream in behind Suspense and
// the rest of the page doesn't wait for them. The proxy keeps signed-out
// visitors out, and each page re-checks the user itself.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      {/* First Tab stop: lets keyboard and screen-reader users jump past the navigation. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-input focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        Skip to main content
      </a>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar />
        {/* Room at the bottom on phones so the fixed bottom bar never covers the last control. */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1100px] flex-1 px-5 pt-2 pb-[calc(72px+env(safe-area-inset-bottom)+24px)] focus:outline-none md:px-8 md:py-10 lg:px-10"
        >
          {children}
        </main>
      </div>
      <Suspense fallback={<BottomNavView pathname={null} />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
