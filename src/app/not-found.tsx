import { NotFoundContent } from "@/components/layout/not-found-content";

// Shown for any address that doesn't exist outside the signed-in area (and for
// signed-out visitors). Inside the root layout, so it keeps the cream background
// and fonts. It is the page's only landmark, so it renders its own <main>.
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <NotFoundContent />
    </main>
  );
}
