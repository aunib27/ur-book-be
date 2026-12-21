import { NotFoundContent } from "@/components/layout/not-found-content";

// Shown when a signed-in page calls notFound() (for example a book that isn't in
// your library). It renders inside the signed-in layout, so the navigation stays
// and the layout's <main> is the only landmark: a <div> here, not a second <main>.
export default function AppNotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <NotFoundContent />
    </div>
  );
}
