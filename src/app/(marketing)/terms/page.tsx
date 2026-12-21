import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/layout/legal-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      intro="These are the simple ground rules for using Ur Book Be. By creating an account you agree to them."
    >
      <LegalSection title="The service">
        <p>
          Ur Book Be is a free, private reading journal and book tracker. It is provided as it is, during an early
          period, so features may change and it may sometimes be unavailable.
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <ul className="list-disc space-y-1 pl-6">
          <li>Use a real email address you can access, and keep your password to yourself.</li>
          <li>You are responsible for what happens under your account.</li>
          <li>One person, one account. Please don&apos;t create accounts to get around limits.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Your content">
        <p>
          Your reviews, notes, quotes and tags belong to you. We only store them so the app can show them back to you.
          Quotes should be short passages for your personal reference.
        </p>
      </LegalSection>

      <LegalSection title="Please don&apos;t">
        <ul className="list-disc space-y-1 pl-6">
          <li>Try to access other people&apos;s data or break the app&apos;s security.</li>
          <li>Overload the service, for example with automated bulk searches.</li>
          <li>Use it to store anything unlawful.</li>
        </ul>
        <p>We may suspend accounts that do.</p>
      </LegalSection>

      <LegalSection title="Book information">
        <p>
          Book details and covers come from Open Library and may be incomplete or wrong. You can correct them for your
          own copy of a book.
        </p>
      </LegalSection>

      <LegalSection title="Ending your account">
        <p>
          You can export your data and delete your account at any time from Settings. Deletion is permanent. We may
          also close the service; if that happens we will try to give notice so you can export your library first.
        </p>
      </LegalSection>

      <LegalSection title="Liability">
        <p>
          The service is provided without warranties. To the extent the law allows, we are not liable for lost data or
          other losses from using it, which is why we offer an export you can keep a copy with.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>We may update these terms. The date at the top shows when they last changed.</p>
      </LegalSection>
    </LegalPage>
  );
}
