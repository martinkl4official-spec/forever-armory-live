import { ChevronLeft, ChevronRight } from "lucide-react";
import type { FdbPage } from "@/lib/intelligence/providers/foreverdb-api";

export function CatalogPagination({
  page,
  count,
  pageSize,
  onChange,
}: {
  page: FdbPage;
  count: number;
  pageSize: number;
  onChange: (offset: number) => void;
}) {
  if (page.offset === 0 && page.nextOffset === null) return null;

  return (
    <nav className="catalog-pages" aria-label="Result pages">
      <button
        type="button"
        disabled={page.offset === 0}
        onClick={() => onChange(Math.max(0, page.offset - pageSize))}
      >
        <ChevronLeft size={16} aria-hidden /> Previous
      </button>
      <span>
        {count > 0 ? `${page.offset + 1}–${page.offset + count}` : "No results"}
        {page.total != null ? ` of ${page.total}` : ""}
      </span>
      <button
        type="button"
        disabled={page.nextOffset == null}
        onClick={() => page.nextOffset != null && onChange(page.nextOffset)}
      >
        Next <ChevronRight size={16} aria-hidden />
      </button>
    </nav>
  );
}
