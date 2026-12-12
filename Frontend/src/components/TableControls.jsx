import { Search, ChevronLeft, ChevronRight } from "lucide-react";

export function SearchSortBar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  sortValue,
  onSortChange,
  sortOptions = [],
  filters = null,
}) {
  return (
    <div className="flex flex-col md:flex-row gap-3 mb-4 items-stretch md:items-center justify-between bg-gray-50 p-3 rounded-xl border border-gray-200">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        {filters}
        {sortOptions.length > 0 && (
          <select
            value={sortValue}
            onChange={(e) => onSortChange(e.target.value)}
            className="border rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

export function PaginationBar({ page, pages, total, onPageChange, itemLabel = "records" }) {
  if (!pages || pages <= 1) {
    return total !== undefined ? (
      <p className="text-xs text-gray-500 mt-3">Showing {total} {itemLabel}</p>
    ) : null;
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t text-sm">
      <span className="text-xs text-gray-500">
        Page <strong>{page}</strong> of <strong>{pages}</strong> ({total} total {itemLabel})
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="px-3 py-1.5 border rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 flex items-center gap-1 text-xs font-semibold"
        >
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pages, page + 1))}
          disabled={page >= pages}
          className="px-3 py-1.5 border rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 flex items-center gap-1 text-xs font-semibold"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
