import type { Metadata } from "next";
import Link from "next/link";
import { BookSearch } from "@/components/books/book-search";

export const metadata: Metadata = { title: "Add a book" };

// The page itself is static; the search box talks to /api/books/search, which
// checks that the user is signed in (and the proxy already guards /library).
export default function AddBookPage() {
  return (
    <div className="space-y-8">
      <div>
        <Link href="/home" className="inline-block py-1.5 text-sm text-muted underline-offset-4 hover:underline">
          ← Home
        </Link>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">Add a book</h1>
        <p className="mt-3 max-w-prose text-muted">
          Search Open Library by title, author or ISBN, then choose where the book belongs in your reading life.
        </p>
      </div>
      <BookSearch />
    </div>
  );
}
