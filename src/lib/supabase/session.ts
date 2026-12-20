import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

// Used only by proxy.ts. On every request it:
//   1. lets Supabase refresh an expiring session and
//   2. copies the refreshed cookies onto the response, so the browser and the
//      server stay in sync.
// It also reports whether the visitor looks signed in.
//
// getClaims() checks the session token's signature without a network call
// when possible, which is right for the proxy's quick "should this person
// see this page?" redirects. It is NOT used to authorise anything: pages and
// Server Actions re-check with getUser() (see lib/auth/user.ts), and
// Postgres RLS is the real security boundary.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Stops CDNs from caching a response that carries a session cookie.
        for (const [header, value] of Object.entries(headers)) {
          response.headers.set(header, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  return { response: () => response, isAuthenticated: Boolean(data?.claims) };
}
