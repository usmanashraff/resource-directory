import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

type ListPaginationProps = {
  page: number;
  totalPages: number;
  /** The address of a page, keeping the other filters in place. */
  getHref: (page: number) => string;
};

/** The page numbers to show: the ends and a few around the current page. */
function getVisiblePages(page: number, totalPages: number) {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted]
    .filter((item) => item >= 1 && item <= totalPages)
    .sort((a, b) => a - b);
  const result: (number | "gap")[] = [];

  pages.forEach((item, index) => {
    if (index > 0 && item - pages[index - 1] > 1) result.push("gap");

    result.push(item);
  });

  return result;
}

const disabledClass = "pointer-events-none opacity-50";

/** Previous, numbered and next links for a list that is paged on the server. */
export function ListPagination({
  page,
  totalPages,
  getHref,
}: ListPaginationProps) {
  if (totalPages <= 1) return null;

  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <Pagination aria-label="Pages">
      <PaginationContent className="flex-wrap justify-center gap-1">
        <PaginationItem>
          <PaginationPrevious
            href={hasPrevious ? getHref(page - 1) : undefined}
            aria-disabled={!hasPrevious}
            tabIndex={hasPrevious ? undefined : -1}
            className={cn(!hasPrevious && disabledClass)}
          />
        </PaginationItem>

        {getVisiblePages(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <PaginationItem key={`gap-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <PaginationLink
                href={getHref(item)}
                isActive={item === page}
                aria-label={`Page ${item}`}
              >
                {item}
              </PaginationLink>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          <PaginationNext
            href={hasNext ? getHref(page + 1) : undefined}
            aria-disabled={!hasNext}
            tabIndex={hasNext ? undefined : -1}
            className={cn(!hasNext && disabledClass)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
