import Link from "next/link";
import { Search } from "lucide-react";
import {
  buildResponsesQuery,
  type ResponseFilters as Filters,
} from "@/features/survey/response-filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StatusCounts = { PENDING: number; APPROVED: number; REJECTED: number };

type ResponseFiltersProps = {
  basePath: string;
  filters: Filters;
  counts: StatusCounts;
};

const statusTabs = [
  { value: null, label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
] as const;

/**
 * Search box and status tabs. Both are plain links and a plain form, so the
 * page filters on the server and keeps the choice in the address.
 */
export function ResponseFilters({
  basePath,
  filters,
  counts,
}: ResponseFiltersProps) {
  const total = counts.PENDING + counts.APPROVED + counts.REJECTED;

  return (
    <div className="space-y-4">
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {statusTabs.map((tab) => {
          const active = filters.status === tab.value;
          const count = tab.value ? counts[tab.value] : total;

          return (
            <Link
              key={tab.label}
              href={`${basePath}${buildResponsesQuery({
                q: filters.q,
                status: tab.value,
              })}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "hover:bg-muted",
              )}
            >
              {tab.label}
              <span className={active ? "" : "text-muted-foreground"}>
                {count}
              </span>
            </Link>
          );
        })}
      </nav>

      <form
        method="get"
        action={basePath}
        role="search"
        className="flex flex-wrap gap-2"
      >
        {filters.status ? (
          <input type="hidden" name="status" value={filters.status} />
        ) : null}
        <div className="relative min-w-0 flex-1 basis-60">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search responses"
            aria-label="Search responses"
            maxLength={100}
            className="pl-9"
          />
        </div>
        <Button type="submit">Search</Button>
        {filters.q ? (
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <Link
                href={`${basePath}${buildResponsesQuery({ status: filters.status })}`}
              />
            }
          >
            Clear
          </Button>
        ) : null}
      </form>
    </div>
  );
}
