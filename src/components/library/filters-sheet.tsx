import { FilterSheet } from "@/components/ui/filter-sheet";
import { sheetFieldClass } from "@/components/ui/filter-sheet-styles";
import { LIBRARY_SORTS, SORT_LABELS, type LibraryFilters } from "@/lib/books/library-filters";

type FiltersSheetProps = {
  filters: LibraryFilters;
  tags: { id: string; name: string }[];
  /** Where "Reset" goes: the same page without tag and sort. */
  resetHref: string;
};

// The Library's "Filters" sheet: tag and sort (status and search stay on the page).
export function FiltersSheet({ filters, tags, resetHref }: FiltersSheetProps) {
  // Status and search are visible on the page already, so only these count.
  const active = (filters.tag ? 1 : 0) + (filters.sort !== "added" ? 1 : 0);
  return (
    <FilterSheet buttonLabel="Filters" action="/library" hidden={{ status: filters.status, q: filters.q }} activeCount={active} resetHref={resetHref}>
      {tags.length > 0 && (
        <div>
          <label htmlFor="library-tag" className="block text-sm font-medium text-ink">
            Tag
          </label>
          <select id="library-tag" name="tag" defaultValue={filters.tag ?? ""} className={sheetFieldClass}>
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor="library-sort" className="block text-sm font-medium text-ink">
          Sort by
        </label>
        <select id="library-sort" name="sort" defaultValue={filters.sort} className={sheetFieldClass}>
          {LIBRARY_SORTS.map((s) => (
            <option key={s} value={s}>
              {SORT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
    </FilterSheet>
  );
}
