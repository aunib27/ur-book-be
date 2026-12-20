import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { FormSkeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Welcome back</h1>
      <p className="mt-2 text-muted">Log in to pick up where you left off.</p>

      <div className="mt-6">
        {/* The query string (?next=, ?error=) is only known per request, so
            it is read inside Suspense; the heading above stays static. */}
        <Suspense fallback={<FormSkeleton fields={2} />}>
          <LoginFormWithParams searchParams={searchParams} />
        </Suspense>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-brown underline underline-offset-4 hover:text-ink">
          Create an account
        </Link>
      </p>
    </>
  );
}

async function LoginFormWithParams({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeNextPath(params.next, "") : "";
  const linkError = params.error === "link";

  return <LoginForm next={next || undefined} linkError={linkError} />;
}
