import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile, requireUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

// Placeholder dashboard. The real one (currently reading, books read this
// year) is Milestone 8. For now it proves that sign-in works and that the
// signed-in user can read their own profile through Row Level Security.
async function HomeContent() {
  const user = await requireUser();
  const profile = await getProfile();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-brown">Home</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">
          {profile?.display_name ? `Welcome, ${profile.display_name}` : "Welcome"}
        </h1>
        <p className="mt-3 max-w-prose text-muted">
          Your reading journal is ready. Your library, bookshelf and reading stats will appear here as we build them.
        </p>
      </div>

      <Link
        href="/library/add"
        className="inline-block rounded-input bg-sage px-5 py-3 text-base font-semibold text-ink shadow-sm transition-colors hover:bg-sage/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        Add a book
      </Link>

      <section className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 className="font-serif text-xl font-semibold">Your account</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Signed in as</dt>
            <dd className="mt-1 break-all font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted">Timezone</dt>
            <dd className="mt-1 font-medium">{profile?.timezone ?? "UTC"}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-5 w-full max-w-prose" />
      </div>
      <Skeleton className="h-36 w-full" />
    </div>
  );
}
