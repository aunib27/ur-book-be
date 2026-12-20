// Reads the two PUBLIC Supabase settings and fails with a clear message if
// they are missing. (The secret key is never read here.)
// Each variable must be written out in full as process.env.NEXT_PUBLIC_...
// so Next.js can inline it into browser code.
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
        "Copy .env.example to .env.local and fill in the values.",
    );
  }

  return { url, key };
}
