import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ResourceFilters as Filters } from "@/features/resource/resource-filters";

type ResourceFiltersProps = {
  basePath: string;
  filters: Filters;
  categories: { id: number; name: string }[];
};

/** A plain GET form, so searching works on the server and lives in the address. */
export function ResourceFilters({
  basePath,
  filters,
  categories,
}: ResourceFiltersProps) {
  const isFiltered = filters.q !== "" || filters.categoryId !== null;

  return (
    <form
      action={basePath}
      method="get"
      role="search"
      className="flex flex-col gap-2 sm:flex-row"
    >
      <Input
        type="search"
        name="q"
        defaultValue={filters.q}
        maxLength={100}
        placeholder="Search resources"
        aria-label="Search resources"
        className="sm:max-w-sm"
      />
      <select
        name="category"
        defaultValue={filters.categoryId ?? ""}
        aria-label="Filter by category"
        className="h-11 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-56"
      >
        <option value="">All categories</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
      <Button type="submit">
        <Search aria-hidden="true" />
        Search
      </Button>
      {isFiltered ? (
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link href={basePath} />}
        >
          Clear
        </Button>
      ) : null}
    </form>
  );
}
