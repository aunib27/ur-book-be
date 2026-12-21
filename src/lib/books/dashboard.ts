import "server-only";
import { getProfile, requireUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/utils/dates";

// Data for the home dashboard (BLUEPRINT M8). RLS limits every query to the
// caller's own rows; the explicit user_id filters are a second safety net.

export async function getDashboard() {
  const user = await requireUser();
  const profile = await getProfile();
  const supabase = await createClient();

  // "Books read in year X" = status read AND finished_at in X, with X taken in
  // the user's own timezone (CLAUDE.md domain rules).
  const year = Number(todayIn(profile?.timezone).slice(0, 4));

  const [reading, readThisYear] = await Promise.all([
    supabase
      .from("user_books")
      .select("id, current_page, book:books(title, authors, cover_url, page_count)")
      .eq("user_id", user.id)
      .eq("status", "currently_reading")
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase
      .from("user_books")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "read")
      .gte("finished_at", `${year}-01-01`)
      .lte("finished_at", `${year}-12-31`),
  ]);
  if (reading.error) throw new Error(`Could not load your dashboard: ${reading.error.message}`);
  if (readThisYear.error) throw new Error(`Could not load your dashboard: ${readThisYear.error.message}`);

  return {
    displayName: profile?.display_name ?? null,
    year,
    readThisYear: readThisYear.count ?? 0,
    currentlyReading: (reading.data ?? []).flatMap((row) => (row.book ? [{ ...row, book: row.book }] : [])),
  };
}
