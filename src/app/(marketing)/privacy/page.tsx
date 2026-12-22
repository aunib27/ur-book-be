import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/layout/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro="Ur Book Be is a private reading journal. Your library, notes and quotes are for you alone: nobody else can see them, and we do not sell or share them."
    >
      <LegalSection title="What we store">
        <ul className="list-disc space-y-1 pl-6">
          <li>Your email address and a password (the password is stored only as a secure hash, never in plain text).</li>
          <li>Your display name, timezone and yearly reading goal, if you set them.</li>
          <li>
            Your library: the books you add, their reading status, dates, page progress, ratings, reviews, reactions,
            genres, tags and quotes.
          </li>
          <li>
            If you import from Lithium: the books, highlights and bookmarks you choose to import. The files you pick are read on
            your own device and are never uploaded; only the books you confirm are sent.
          </li>
          <li>Books you add by hand, and any edits you make to a book&apos;s details (kept as your own private copy).</li>
        </ul>
      </LegalSection>

      <LegalSection title="Who can see it">
        <p>
          Only you. Every table in our database is protected by row-level security, so a signed-in user can only read
          and change their own rows. There are no public profiles and no sharing features.
        </p>
        <p>
          Books that come from Open Library (title, author, cover link, page count and similar catalogue details) are
          kept in one shared catalogue so they are only stored once. That catalogue holds no personal data. It does not
          say who has a book.
        </p>
      </LegalSection>

      <LegalSection title="Services that help us run the app">
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Supabase</strong> hosts our database and handles sign-in and the emails that confirm your address or
            reset your password.
          </li>
          <li>
            <strong>Our web host</strong> serves the website. Like any host, it may keep ordinary server logs for a
            short time.
          </li>
          <li>
            <strong>Open Library</strong> (a project of the Internet Archive) is where book searches go. Your search
            words are sent from our server, not from your browser, and are not linked to your account or email. Book
            covers are loaded by your browser directly from Open Library&apos;s cover servers, so Open Library can see
            your IP address when it sends you a cover image.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Cookies and tracking">
        <p>
          We use only the cookies needed to keep you signed in. We use no analytics, no advertising and no tracking
          scripts. Fonts are served from our own site.
        </p>
      </LegalSection>

      <LegalSection title="Your choices">
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Export:</strong> in Settings, &quot;Download CSV&quot; gives you your whole library as a file.
          </li>
          <li>
            <strong>Edit:</strong> you can change or remove any book, review, quote or tag at any time.
          </li>
          <li>
            <strong>Delete:</strong> in Settings, &quot;Delete my account&quot; permanently removes your account and
            everything linked to it, immediately. It cannot be undone. (Backups kept by our database provider may take
            a short while to age out.)
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Changes">
        <p>If we change how we handle your data, we will update this page and its date.</p>
      </LegalSection>
    </LegalPage>
  );
}
