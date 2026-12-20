import { Suspense } from "react";
import { AppHeader, AppHeaderFallback } from "@/components/layout/app-header";

// Frame for every signed-in page (BLUEPRINT section 7.1, the (app) area).
// The header reads the session, so it streams in behind Suspense and the rest
// of the page doesn't wait for it. The proxy keeps signed-out visitors out,
// and each page re-checks the user itself.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderFallback />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-8 pb-24 sm:px-8 sm:py-12">{children}</main>
    </div>
  );
}
