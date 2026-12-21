import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { PillLink } from "./pill-link";

const navLink =
  "inline-flex min-h-11 items-center rounded-input px-1 font-medium transition-colors hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brown";

export function LandingHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 sm:py-6">
      <Link
        href="/"
        aria-label="Ur Book Be, home"
        className="inline-flex min-h-11 items-center rounded-input focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brown"
      >
        <Logo alt="" className="h-9 w-auto sm:h-[42px]" />
      </Link>
      <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 gap-y-1 sm:gap-x-6">
        <a href="#features" className={`${navLink} text-muted`}>
          Features
        </a>
        <a href="#how" className={`${navLink} text-muted`}>
          How it works
        </a>
        <Link href="/login" className={`${navLink} text-ink`}>
          Log in
        </Link>
        <PillLink href="/signup" size="md">
          Sign up
        </PillLink>
      </nav>
    </header>
  );
}
