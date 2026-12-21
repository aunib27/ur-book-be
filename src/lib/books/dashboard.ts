import "server-only";
import { getProfile, requireUser } from "@/lib/auth/user";
import { effectivePageCount } from "@/lib/books/page-count";
import { createClient } from "@/lib/supabase/server";
import { goalProgress } from "@/lib/stats/compute";
import { hourIn, todayIn } from "@/lib/utils/dates";

// Data for the home dashboard (BLUEPRINT M8). RLS limits every query to the
// caller's own rows; the explicit user_id filters are a second safety net.

export async function getDashboard() {
  const user = await requireUser();
  const profile = await getProfile();
  const supabase = await createClient();

  // "Books read in year X" = status read AND finished_at in X, with X taken in
  // the user's own timezone (CLAUDE.md domain rules).
  const today = todayIn(profile?.timezone);
  const year = Number(today.slice(0, 4));

  const [reading, readThisYear, recent, total] = await Promise.all([
    supabase
      .from("user_books")
      .select("id, current_page, page_count_override, book:books(title, authors, cover_url, page_count)")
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
    supabase
      .from("user_books")
      .select("id, rating, finished_at, book:books(title, authors, cover_url)")
      .eq("user_id", user.id)
      .eq("status", "read")
      .not("finished_at", "is", null)
      .order("finished_at", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(6),
    // Every book in the library, whatever its status: tells a brand-new reader
    // from one whose books are all on the Want to Read list.
    supabase.from("user_books").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  if (reading.error) throw new Error(`Could not load your dashboard: ${reading.error.message}`);
  if (readThisYear.error) throw new Error(`Could not load your dashboard: ${readThisYear.error.message}`);
  if (total.error) throw new Error(`Could not load your dashboard: ${total.error.message}`);
  if (recent.error) throw new Error(`Could not load your dashboard: ${recent.error.message}`);
  const readCount = readThisYear.count ?? 0;
  const goal = profile?.yearly_reading_goal ?? null;

  return {
    displayName: profile?.display_name ?? null,
    hour: hourIn(profile?.timezone),
    totalBooks: total.count ?? 0,
    year,
    readThisYear: readCount,
    goal: goal ? goalProgress(readCount, goal, today) : null,
    recentlyFinished: (recent.data ?? []).flatMap((row) => (row.book ? [{ ...row, book: row.book }] : [])),
    // page_count already reflects the reader's own number when they set one.
    currentlyReading: (reading.data ?? []).flatMap((row) =>
      row.book ? [{ ...row, book: { ...row.book, page_count: effectivePageCount(row.page_count_override, row.book.page_count) } }] : [],
    ),
  };
}
