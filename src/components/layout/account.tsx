import { logout } from "@/app/(app)/actions";
import { getProfile, requireUser } from "@/lib/auth/user";

// Who is signed in, shown two ways:
//  - AccountBlock: at the bottom of the sidebar/rail (768px and up).
//  - AccountMenu: the round button in the phone top bar; it opens a small
//    panel (the HTML "popover" feature: closes on Esc or a tap outside, no
//    script needed). Log out is also in Settings, in case popovers are missing.

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown";

async function who() {
  const user = await requireUser();
  const profile = await getProfile();
  const name = profile?.display_name?.trim() || user.email || "";
  // First character (not first UTF-16 unit), so names in any script work.
  const initial = (Array.from(name)[0] ?? "?").toUpperCase();
  return { name, email: user.email ?? "", initial };
}

export async function AccountBlock() {
  const { name, initial } = await who();
  return (
    <div className="mt-auto border-t border-line pt-3">
      <div className="flex flex-col items-center gap-1 lg:flex-row lg:gap-2.5 lg:px-2">
        <span
          aria-hidden="true"
          title={name}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sage-deep font-semibold text-surface"
        >
          {initial}
        </span>
        <div className="flex min-w-0 flex-col items-center lg:items-start">
          <span className="hidden max-w-full truncate text-sm font-semibold lg:block" title={name}>
            {name}
          </span>
          <form action={logout}>
            <button
              type="submit"
              className={`inline-flex min-h-11 items-center rounded-input px-2 text-xs text-muted underline underline-offset-4 hover:text-ink lg:px-0 lg:text-[13px] ${focusRing}`}
            >
              Log out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export async function AccountMenu() {
  const { name, email, initial } = await who();
  return (
    <>
      <button
        type="button"
        popoverTarget="account-menu"
        aria-label="Account menu"
        className={`flex size-11 items-center justify-center rounded-full bg-sage-deep text-base font-semibold text-surface ${focusRing}`}
      >
        {initial}
      </button>
      <div
        id="account-menu"
        popover="auto"
        className="fixed inset-auto top-16 right-5 m-0 w-64 rounded-card border border-line bg-surface p-4 text-ink shadow-soft"
      >
        <p className="text-sm text-muted">Signed in as</p>
        <p className="mt-0.5 font-semibold wrap-anywhere">{name}</p>
        {email && email !== name && <p className="text-sm text-muted wrap-anywhere">{email}</p>}
        <form action={logout} className="mt-3">
          <button
            type="submit"
            className={`flex min-h-11 w-full items-center justify-center rounded-input border border-line bg-surface px-4 text-sm font-medium transition-colors hover:border-sage ${focusRing}`}
          >
            Log out
          </button>
        </form>
      </div>
    </>
  );
}

/** Stands in for the round account button while the profile loads. */
export function AccountSkeleton() {
  return <span aria-hidden="true" className="block size-11 rounded-full bg-line/70 motion-safe:animate-pulse" />;
}
