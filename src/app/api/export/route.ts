import { NextResponse } from "next/server";
import { buildLibraryCsv } from "@/lib/books/export";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/utils/dates";

// GET /api/export: downloads the signed-in user's library as a CSV file
// (BLUEPRINT M12). Only their own rows are read (RLS + explicit user_id filter).
export async function GET() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return NextResponse.json({ error: "Please log in to export your data." }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  }

  try {
    const { data: profile } = await supabase.from("profiles").select("timezone").eq("id", data.user.id).maybeSingle();
    const csv = await buildLibraryCsv(data.user.id, supabase);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ur-book-be-library-${todayIn(profile?.timezone)}.csv"`,
        // Personal data: never cache it in the browser or a shared cache.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("export failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "We couldn't build your export. Please try again." }, { status: 500 });
  }
}
