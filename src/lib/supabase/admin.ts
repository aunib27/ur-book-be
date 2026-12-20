import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Supabase client that uses the SECRET key and therefore bypasses Row Level
// Security. By project rule (CLAUDE.md) it is used for exactly one thing:
// inserting shared Open Library books into `books`, whose data the SERVER
// fetched from Open Library itself (see lib/openlibrary/shared-book.ts).
// Never use it for anything a user can influence, and never import it from a
// Client Component ("server-only" makes the build fail if someone tries).
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (server-only, in .env.local).");
  }

  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
