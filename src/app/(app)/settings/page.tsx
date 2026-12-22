import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/(app)/actions";
import { FillGenres } from "@/components/settings/fill-genres";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { SettingsForm } from "@/components/settings/settings-form";
import { Skeleton } from "@/components/ui/skeleton";
import { TagManager } from "@/components/settings/tag-manager";
import { getProfile, requireUser } from "@/lib/auth/user";
import { getUserTags } from "@/lib/books/extras";
import { createClient } from "@/lib/supabase/server";
import { listTimeZones } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="max-w-xl space-y-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-brown">Settings</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Your profile</h1>
      </div>
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}

async function SettingsContent() {
  const user = await requireUser();
  const [profile, tags] = await Promise.all([getProfile(), getUserTags()]);
  // How many of the user's Open Library books still have no genre.
  const supabase = await createClient();
  const { count: missingGenres } = await supabase
    .from("user_books")
    .select("id, book:books!inner(source)", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("genre_id", null)
    .eq("book.source", "openlibrary");

  return (
    <>
      <section className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 className="text-sm font-medium text-muted">Signed in as</h2>
        <p className="mt-1 break-all font-medium">{user.email}</p>
        {/* Also in the account menu and sidebar; kept here so it is always reachable. */}
        <form action={logout} className="mt-4">
          <button
            type="submit"
            className="min-h-11 rounded-input border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
          >
            Log out
          </button>
        </form>
      </section>
      <section aria-labelledby="profile-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="profile-heading" className="sr-only">
          Profile settings
        </h2>
        <SettingsForm
          displayName={profile?.display_name ?? ""}
          yearlyGoal={profile?.yearly_reading_goal?.toString() ?? ""}
          timezone={profile?.timezone ?? "UTC"}
          timezones={listTimeZones()}
        />
      </section>
      <section aria-labelledby="tags-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="tags-heading" className="font-serif text-xl font-semibold">
          Your tags
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">Deleting a tag removes the label only; your books stay.</p>
        <TagManager tags={tags} />
      </section>
      <section aria-labelledby="genres-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="genres-heading" className="font-serif text-xl font-semibold">
          Genres
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          New Open Library books get a genre automatically, based on Open Library&apos;s own subjects. It is a guess, so you
          can change it on any book.
        </p>
        <FillGenres missing={missingGenres ?? 0} />
      </section>
      <section aria-labelledby="import-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="import-heading" className="font-serif text-xl font-semibold">
          Import from Lithium
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          Bring your books and highlights from the Lithium reader app. Your files are read on your device and you review everything before it is saved.
        </p>
        <Link
          href="/import"
          className="inline-flex min-h-11 items-center rounded-input border border-line px-4 text-sm font-semibold hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          Import books
        </Link>
      </section>
      <section aria-labelledby="export-heading" className="rounded-card border border-line bg-surface p-6 shadow-soft">
        <h2 id="export-heading" className="font-serif text-xl font-semibold">
          Export your data
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          Download your whole library (ratings, reviews, dates, tags and quotes) as a CSV file that opens in Excel or Google Sheets.
        </p>
        {/* A plain link: the browser downloads the file; no client code needed. */}
        <a
          href="/api/export"
          download
          className="inline-block rounded-input border border-line px-4 py-2 text-sm font-semibold hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
        >
          Download CSV
        </a>
      </section>
      <p className="text-sm text-muted">
        Read our{" "}
        <Link href="/privacy" className="text-brown underline underline-offset-4 hover:text-ink">
          Privacy
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="text-brown underline underline-offset-4 hover:text-ink">
          Terms
        </Link>
        .
      </p>
      <section aria-labelledby="danger-heading" className="rounded-card border border-danger/30 bg-surface p-6 shadow-soft">
        <h2 id="danger-heading" className="font-serif text-xl font-semibold text-danger">
          Delete account
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          Removes your account and everything in it. Shared catalogue entries from Open Library contain no personal data and stay.
        </p>
        <DeleteAccountForm />
      </section>
    </>
  );
}

function SettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading settings" className="space-y-4">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
