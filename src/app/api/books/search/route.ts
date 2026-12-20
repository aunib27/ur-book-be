import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { withLibraryStatus } from "@/lib/books/library-status";
import { openLibraryErrorMessage } from "@/lib/openlibrary/types";
import { searchOpenLibrary } from "@/lib/openlibrary/search";
import { createClient } from "@/lib/supabase/server";

// GET /api/books/search?q=...  (BLUEPRINT 6.3)
// Open Library is only ever called from here (the server), never from the
// browser. Only signed-in users may search, so the endpoint can't be used as
// a free public proxy to Open Library.

const querySchema = z.string().trim().min(2, "Type at least 2 characters.").max(200, "That search is too long.");

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return NextResponse.json({ error: "Please log in to search." }, { status: 401 });
  }

  const parsed = querySchema.safeParse(request.nextUrl.searchParams.get("q") ?? "");
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid search." }, { status: 400 });
  }

  try {
    const results = await searchOpenLibrary(parsed.data);
    const withStatus = await withLibraryStatus(supabase, results);
    // The response contains the user's own library status, which changes the
    // moment they add a book, so it must never be cached (not by a shared cache,
    // and not by the browser, which would show a stale "not in your library").
    return NextResponse.json({ results: withStatus }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: openLibraryErrorMessage(error) }, { status: 502 });
  }
}
