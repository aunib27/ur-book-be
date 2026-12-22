import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/session";

// Next.js 16 calls this file "proxy" (it used to be called "middleware").
// It runs before every matched request to keep the login session fresh and to
// do quick redirects. It is a convenience, not the security boundary: pages
// and Server Actions verify the user again, and the database enforces RLS.

// Pages that need a signed-in user (BLUEPRINT section 7.1, the (app) area).
const PROTECTED_PREFIXES = ["/home", "/library", "/bookshelf", "/statistics", "/settings", "/import"];

// Pages that only make sense when signed out. /reset-password is deliberately
// NOT here: the email link signs the user in first, then lands on it.
const GUEST_ONLY_PATHS = ["/login", "/signup", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Safety net: if Supabase's "Redirect URLs" list doesn't include our
  // /auth/confirm page, it sends email links to the site root as /?code=...
  // Forward those to the page that knows how to finish the sign-in.
  if (pathname === "/" && request.nextUrl.searchParams.has("code")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/confirm";
    return NextResponse.redirect(url);
  }

  const { response, isAuthenticated } = await updateSession(request);

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const isGuestOnly = GUEST_ONLY_PATHS.includes(pathname);

  if (!isAuthenticated && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return redirectWithSessionCookies(url, response());
  }

  if (isAuthenticated && isGuestOnly) {
    const url = request.nextUrl.clone();
    url.pathname = "/home";
    url.search = "";
    return redirectWithSessionCookies(url, response());
  }

  return response();
}

// A redirect must carry the refreshed session cookies (and no-cache headers)
// that updateSession() put on the normal response.
function redirectWithSessionCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}

export const config = {
  // Everything except static files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
