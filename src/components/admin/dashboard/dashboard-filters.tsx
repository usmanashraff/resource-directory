import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DateRange } from "@/features/dashboard/date-range";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

type DashboardFiltersProps = {
  range: DateRange;
  years: number[];
};

/**
 * A plain form that sends its choices in the address, so the server works out
 * the period and the page can be shared or reloaded.
 */
export function DashboardFilters({ range, years }: DashboardFiltersProps) {
  const { selected } = range;
  const hasFilter = range.start !== null;

  return (
    <form
      method="get"
      action="/admin"
      className="space-y-4 rounded-xl border p-4"
      aria-label="Filter by period"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="filter-year">Year</Label>
          <select
            id="filter-year"
            name="year"
            defaultValue={selected.year}
            className={selectClass}
          >
            <option value="">Any year</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="filter-month">Month</Label>
          <select
            id="filter-month"
            name="month"
            defaultValue={selected.month}
            className={selectClass}
          >
            <option value="">Any month</option>
            {months.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="filter-from">From date</Label>
          <Input
            id="filter-from"
            type="date"
            name="from"
            defaultValue={selected.from}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="filter-to">To date</Label>
          <Input
            id="filter-to"
            type="date"
            name="to"
            defaultValue={selected.to}
          />
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Pick a year and month, or a day or range of days. Days win if both are
        filled in. Days are counted in UTC.
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="submit">Apply</Button>
        {hasFilter ? (
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin" />}
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    </form>
  );
}
