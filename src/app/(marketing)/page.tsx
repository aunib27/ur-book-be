import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Features } from "@/components/landing/features";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";

// Shown after account deletion (the action redirects to /?account=deleted).
async function DeletedNotice({ searchParams }: { searchParams: Promise<{ account?: string }> }) {
  const { account } = await searchParams;
  if (account !== "deleted") return null;
  return (
    <div className="mt-2 mb-4">
      <Alert variant="success">Your account and all its data have been deleted.</Alert>
    </div>
  );
}

export default function LandingPage({ searchParams }: { searchParams: Promise<{ account?: string }> }) {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-7">
      {/* First Tab stop: jump past the header links. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-input focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        Skip to main content
      </a>
      <LandingHeader />
      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <Suspense fallback={null}>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
        <Hero />
        <Features />
        <HowItWorks />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
