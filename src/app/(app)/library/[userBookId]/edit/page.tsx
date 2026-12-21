import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookForm } from "@/components/books/book-form";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/user";
import { cleanDescription } from "@/lib/openlibrary/description";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

export const metadata: Metadata = { title: "Edit book details" };

export default function EditBookPage({ params }: PageProps<"/library/[userBookId]/edit">) {
  return (
    <div className="max-w-xl space-y-8">
      <Suspense fallback={<EditSkeleton />}>
        <EditContent params={params} />
      </Suspense>
    </div>
  );
}

async function EditContent({ params }: { params: PageProps<"/library/[userBookId]/edit">["params"] }) {
  const { userBookId } = await params;
  if (!z.uuid().safeParse(userBookId).success) notFound();

  const user = await requireUser();
  const supabase = await createClient();
  // RLS: only the owner's library entry is returned; anything else is a 404.
  const { data: entry } = await supabase
    .from("user_books")
    .select("id, book:books(*)")
    .eq("id", userBookId)
    .eq("user_id", user.id)
    .maybeSingle();
  const book = entry?.book;
  if (!entry || !book) notFound();

  return (
    <>
      <div>
        <Link href={`/library/${entry.id}`} className="inline-block py-1.5 text-sm text-muted underline-offset-4 hover:underline">
          ← Back to book
        </Link>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">Edit details</h1>
      </div>
      {book.source === "openlibrary" && (
        <Alert variant="info">
          This book comes from Open Library, which is shared by all readers. Saving your changes creates your own private
          copy; your notes and progress stay attached, and other readers still see the original.
        </Alert>
      )}
      <BookForm
        mode="edit"
        userBookId={entry.id}
        defaults={{
          title: book.title,
          subtitle: book.subtitle ?? "",
          authors: book.authors.join(", "),
          pageCount: book.page_count?.toString() ?? "",
          publicationYear: book.publication_year?.toString() ?? "",
          coverUrl: book.cover_url ?? "",
          // Open Library text is tidied so the private copy made on save is clean.
          description: book.source === "openlibrary" ? cleanDescription(book.description) : (book.description ?? ""),
        }}
      />
    </>
  );
}

function EditSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
