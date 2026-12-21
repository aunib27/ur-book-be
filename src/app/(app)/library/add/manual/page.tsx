import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookForm } from "@/components/books/book-form";

export const metadata: Metadata = { title: "Add a book by hand" };

// For books Open Library doesn't have. Only the title is required.
// ?title=... pre-fills the title when arriving from a search with no results.
export default function ManualAddPage({ searchParams }: PageProps<"/library/add/manual">) {
  return (
    <div className="max-w-xl space-y-8">
      <div>
        <Link href="/library/add" className="inline-block py-1.5 text-sm text-muted underline-offset-4 hover:underline">
          ← Search Open Library
        </Link>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">Add a book by hand</h1>
        <p className="mt-3 text-muted">
          Only the title is required. The book is private to you; no one else will see it.
        </p>
      </div>
      <Suspense fallback={<BookForm mode="add" />}>
        <PrefilledForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PrefilledForm({ searchParams }: { searchParams: PageProps<"/library/add/manual">["searchParams"] }) {
  const { title } = await searchParams;
  const prefill = typeof title === "string" ? title.slice(0, 500) : "";
  return <BookForm mode="add" defaults={{ title: prefill }} />;
}
