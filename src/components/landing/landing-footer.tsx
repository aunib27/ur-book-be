import Link from "next/link";
import { LogoIcon } from "@/components/ui/logo";

// Brown links (5.2:1 on cream) rather than the light sage, which is just under 4.5:1.
const footerLink =
  "inline-flex min-h-11 items-center rounded-input px-1 text-brown underline underline-offset-4 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brown";

export function LandingFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 pb-12 text-sm text-muted">
      <div className="flex items-center gap-3">
        <LogoIcon className="h-8 w-auto" />
        <span>Ur Book Be. A reading journal.</span>
      </div>
      <nav aria-label="Legal" className="flex gap-4">
        <Link href="/privacy" className={footerLink}>
          Privacy
        </Link>
        <Link href="/terms" className={footerLink}>
          Terms
        </Link>
      </nav>
    </footer>
  );
}
