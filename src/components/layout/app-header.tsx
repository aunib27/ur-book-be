import Link from "next/link";
import { logout } from "@/app/(app)/actions";
import { getProfile, requireUser } from "@/lib/auth/user";
import { Logo, LogoIcon } from "@/components/ui/logo";
import { AppNav } from "./app-nav";

// Top bar of the signed-in area: wordmark, who is signed in, and Log out.
export async function AppHeader() {
  const user = await requireUser();
  const profile = await getProfile();
  const who = profile?.display_name || user.email;

  return (
    <HeaderFrame>
      <AppNav variant="top" />
      <AppNav variant="bottom" />
      <div className="flex items-center gap-3">
        {who && (
          <span className="hidden max-w-[14rem] truncate text-sm text-muted lg:inline" title={user.email ?? undefined}>
            {who}
          </span>
        )}
        <form action={logout}>
          <button
            type="submit"
            className="whitespace-nowrap rounded-input border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown"
          >
            Log out
          </button>
        </form>
      </div>
    </HeaderFrame>
  );
}

// Same bar without the user, shown while the user streams in.
export function AppHeaderFallback() {
  return <HeaderFrame>{null}</HeaderFrame>;
}

function HeaderFrame({ children }: { children: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/home"
          aria-label="Ur Book Be, home"
          className="text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brown"
        >
          <LogoIcon className="h-9 w-auto lg:hidden" />
          <Logo className="hidden h-8 w-auto lg:block" />
        </Link>
        {children}
      </div>
    </header>
  );
}
