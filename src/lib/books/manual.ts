import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Soft duplicate check (BLUEPRINT 6.2): does this user already have a manual
 * book with the same title and first author? Not a database constraint, so a
 * concurrent double-submit can still slip through; that is acceptable.
 */
export async function hasDuplicateManualBook(
  supabase: SupabaseClient<Database>,
  userId: string,
  title: string,
  authors: string[],
  excludeBookId?: string,
): Promise<boolean> {
  // ilike treats % _ \ as wildcards; escape them so the title matches literally.
  const literal = title.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data, error } = await supabase
    .from("books")
    .select("id, authors")
    .eq("source", "manual")
    .eq("created_by", userId)
    .ilike("title", literal);
  if (error) throw new Error(`Duplicate check failed: ${error.message}`);

  const first = (authors[0] ?? "").toLowerCase();
  return (data ?? []).some((b) => b.id !== excludeBookId && (b.authors[0] ?? "").toLowerCase() === first);
}
