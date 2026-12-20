import Link from "next/link";

// Shared frame for login, signup and password pages: the wordmark above a
// soft card, centred on the cream page.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-12">
      <Link
        href="/"
        className="font-serif text-3xl font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brown"
      >
        Ur_book_Be
      </Link>
      <div className="mt-8 w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-soft sm:p-8">
        {children}
      </div>
    </main>
  );
}
