import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Start your reading journal</h1>
      <p className="mt-2 text-muted">Free, private, and just for you.</p>

      <div className="mt-6">
        <SignupForm />
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        By signing up you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-4 hover:text-ink">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">
          Privacy policy
        </Link>
        .
      </p>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brown underline underline-offset-4 hover:text-ink">
          Log in
        </Link>
      </p>
    </>
  );
}
