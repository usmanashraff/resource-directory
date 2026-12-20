"use client";

import { useEffect, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, LocateFixed, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGeolocation } from "@/hooks/use-geolocation";
import { trackCategoryUse } from "@/lib/analytics-client";
import {
  buildDirectoryQuery,
  type DirectoryFilters,
  type DirectoryNear,
  type DirectorySort,
  type DirectoryView,
} from "@/features/directory/directory-filters";

const viewStorageKey = "directory-view";

type DirectoryControlsProps = {
  filters: DirectoryFilters;
  categories: { id: number; name: string }[];
};

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-48";

/**
 * Search, category, sort and view. Every change goes into the address, so the
 * server renders the result and the page can be shared or reloaded.
 */
export function DirectoryControls({
  filters,
  categories,
}: DirectoryControlsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // A visitor who picked the list view keeps it on their next visit.
  useEffect(() => {
    const hasViewInAddress = new URLSearchParams(window.location.search).has(
      "view",
    );

    if (hasViewInAddress || filters.view !== "card") return;

    if (window.localStorage.getItem(viewStorageKey) === "list") {
      router.replace(`/${buildDirectoryQuery({ ...filters, view: "list" })}`, {
        scroll: false,
      });
    }
  }, [filters, router]);

  function go(next: Partial<DirectoryFilters>, keepPage = false) {
    const query = buildDirectoryQuery({
      ...filters,
      page: keepPage ? filters.page : 1,
      more: null,
      ...next,
    });

    startTransition(() => {
      router.push(`/${query}`, { scroll: false });
    });
  }

  const geolocation = useGeolocation();

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();

    go({ q });

    // The search covers category names, so those categories were looked for.
    if (q) {
      const needle = q.toLowerCase();

      trackCategoryUse(
        "search",
        categories.filter((category) =>
          category.name.toLowerCase().includes(needle),
        ),
      );
    }
  }

  function handleCategoryChange(value: string) {
    go({ categoryId: value ? Number(value) : null });

    const chosen = categories.find((category) => String(category.id) === value);

    if (chosen) trackCategoryUse("filter", [chosen]);
  }

  function chooseView(view: DirectoryView) {
    window.localStorage.setItem(viewStorageKey, view);
    go({ view }, true);
  }

  const isFiltered = filters.q !== "" || filters.categoryId !== null;

  return (
    <div className="space-y-3" aria-busy={isPending}>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <form
          role="search"
          onSubmit={handleSearch}
          className="flex flex-1 gap-2 lg:max-w-md"
        >
          <Input
            key={filters.q}
            type="search"
            name="q"
            defaultValue={filters.q}
            maxLength={100}
            placeholder="Search name, category or address"
            aria-label="Search resources"
          />
          <Button type="submit">
            <Search aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Search</span>
          </Button>
        </form>

        <select
          aria-label="Filter by category"
          value={filters.categoryId ?? ""}
          onChange={(event) => handleCategoryChange(event.target.value)}
          className={selectClass}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort resources"
          value={filters.location ? "distance" : (filters.sort ?? "")}
          onChange={(event) =>
            go({
              sort: (event.target.value || null) as DirectorySort | null,
              location: null,
            })
          }
          className={selectClass}
        >
          {filters.location ? (
            <option value="distance" disabled>
              Distance from you
            </option>
          ) : null}
          <option value="">Daily mix</option>
          <option value="az">Name A to Z</option>
          <option value="za">Name Z to A</option>
        </select>

        <div role="group" aria-label="Layout" className="flex gap-1 lg:ml-auto">
          <Button
            type="button"
            variant={filters.view === "card" ? "default" : "outline"}
            aria-pressed={filters.view === "card"}
            onClick={() => chooseView("card")}
          >
            <LayoutGrid aria-hidden="true" />
            Cards
          </Button>
          <Button
            type="button"
            variant={filters.view === "list" ? "default" : "outline"}
            aria-pressed={filters.view === "list"}
            onClick={() => chooseView("list")}
          >
            <List aria-hidden="true" />
            List
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={filters.location ? "default" : "outline"}
            disabled={geolocation.status === "loading"}
            onClick={() => {
              geolocation.clearError();
              geolocation.request((position) =>
                go({ location: position, sort: null }),
              );
            }}
          >
            <LocateFixed aria-hidden="true" />
            {geolocation.status === "loading"
              ? "Finding you..."
              : "My Location"}
          </Button>

          {filters.location ? (
            <>
              <div
                role="group"
                aria-label="Distance order"
                className="flex gap-1"
              >
                {(["nearest", "farthest"] as DirectoryNear[]).map((near) => (
                  <Button
                    key={near}
                    type="button"
                    variant={filters.near === near ? "default" : "outline"}
                    aria-pressed={filters.near === near}
                    onClick={() => go({ near })}
                  >
                    {near === "nearest" ? "Nearest" : "Farthest"}
                  </Button>
                ))}
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => go({ location: null })}
              >
                <X aria-hidden="true" />
                Stop using my location
              </Button>
            </>
          ) : null}
        </div>

        {geolocation.error ? (
          <p role="alert" className="text-sm text-destructive">
            {geolocation.error}
          </p>
        ) : null}
        {filters.location ? (
          <p className="text-sm text-muted-foreground">
            Sorted by distance from you. Places without a map position are not
            listed while this is on.
          </p>
        ) : null}
      </div>

      {isFiltered ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => go({ q: "", categoryId: null })}
        >
          Clear search and category
        </Button>
      ) : null}
    </div>
  );
}
