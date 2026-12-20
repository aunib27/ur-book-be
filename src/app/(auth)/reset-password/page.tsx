import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Alert } from "@/components/ui/alert";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Choose a new password</h1>
      <div className="mt-6">
        <Suspense fallback={<FormSkeleton fields={2} />}>
          <ResetPasswordContent />
        </Suspense>
      </div>
    </>
  );
}

// The emailed link signs the person in and lands here. Without that session
// the form can't work, so explain and offer a way forward instead.
async function ResetPasswordContent() {
  const user = await getUser();

  if (!user) {
    return (
      <div className="space-y-4">
        <Alert variant="error">This reset link has expired or was already used.</Alert>
        <Link
          href="/forgot-password"
          className="inline-block text-sm font-medium text-brown underline underline-offset-4 hover:text-ink"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
