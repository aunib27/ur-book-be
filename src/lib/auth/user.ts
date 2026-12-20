import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// The "Data Access Layer" for the current user. Pages and Server Actions call
// these instead of talking to Supabase auth directly.
//
// getUser() asks the Supabase Auth server to verify the session, so a forged
// or revoked cookie is rejected (BLUEPRINT section 9, rule 3). React's cache()
// makes repeated calls during one request cost a single check.

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

/** The signed-in user, or a redirect to /login. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** The signed-in user's profile row (RLS lets them read only their own). */
export const getProfile = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("display_name, timezone, yearly_reading_goal")
    .eq("id", user.id)
    .maybeSingle();
  return data;
});
