type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The period the dashboard is showing. `end` is the first moment after the
 * period, so a query reads `>= start` and `< end`. Both are null for all
 * time. Days are counted in UTC.
 */
export type DateRange = {
  start: Date | null;
  end: Date | null;
  label: string;
  /** The values that were understood, to fill the filter form again. */
  selected: { year: string; month: string; from: string; to: string };
};

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const dayMs = 24 * 60 * 60 * 1000;

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** A real calendar day as YYYY-MM-DD, or null. 2026-02-30 is not one. */
function parseDay(value: string) {
  if (!dayPattern.test(value)) return null;

  const date = new Date(`${value}T00:00:00.000Z`);

  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

function parseNumber(value: string, min: number, max: number) {
  if (!/^\d{1,4}$/.test(value)) return null;

  const number = Number(value);

  return number >= min && number <= max ? number : null;
}

function toDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Works out the period from the address. A date or date range wins over a
 * year and month. Anything that is not understood is ignored, so a mistyped
 * address shows all time instead of an error.
 */
export function parseDateRange(
  params: SearchParams,
  now = new Date(),
): DateRange {
  const from = parseDay(first(params.from));
  const to = parseDay(first(params.to));

  if (from || to) {
    let start = (from ?? to) as Date;
    let last = (to ?? from) as Date;

    if (start > last) [start, last] = [last, start];

    const end = new Date(last.getTime() + dayMs);
    const isOneDay = start.getTime() === last.getTime();

    return {
      start,
      end,
      label: isOneDay
        ? dayFormatter.format(start)
        : `${dayFormatter.format(start)} to ${dayFormatter.format(last)}`,
      selected: { year: "", month: "", from: toDay(start), to: toDay(last) },
    };
  }

  const month = parseNumber(first(params.month), 1, 12);
  // A month on its own means that month of this year.
  const year =
    parseNumber(first(params.year), 2000, 2100) ??
    (month ? now.getUTCFullYear() : null);

  if (year && month) {
    const start = new Date(Date.UTC(year, month - 1, 1));

    return {
      start,
      end: new Date(Date.UTC(year, month, 1)),
      label: monthFormatter.format(start),
      selected: { year: String(year), month: String(month), from: "", to: "" },
    };
  }

  if (year) {
    return {
      start: new Date(Date.UTC(year, 0, 1)),
      end: new Date(Date.UTC(year + 1, 0, 1)),
      label: String(year),
      selected: { year: String(year), month: "", from: "", to: "" },
    };
  }

  return {
    start: null,
    end: null,
    label: "All time",
    selected: { year: "", month: "", from: "", to: "" },
  };
}
