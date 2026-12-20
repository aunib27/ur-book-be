import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "./env";

// Supabase client for Server Components, Server Actions and Route Handlers.
// It reads the logged-in user's session from cookies, so every query runs as
// that user and Row Level Security applies. Create one per request; never
// store it in a module-level variable.
export async function createClient() {
  // Everything after this line only ever runs for a real request, never while
  // Next.js is prerendering or prefetching. Needed because supabase-js reads
  // the clock (Date.now()) to check whether a session token has expired, and
  // Cache Components rejects clock reads during a prerender. On a real request
  // this resolves immediately.
  await io();

  const cookieStore = await cookies();
  const { url, key } = getSupabaseEnv();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies. This is fine: proxy.ts
          // refreshes the session on every request and writes them there.
        }
      },
    },
  });
}
