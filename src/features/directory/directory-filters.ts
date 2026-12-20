import { z } from "zod";

export const directoryPageSize = 10;

export type DirectorySort = "az" | "za";
export type DirectoryView = "card" | "list";

export type DirectoryFilters = {
  q: string;
  /** A-Z or Z-A. Without one, the daily random order is used. */
  sort: DirectorySort | null;
  view: DirectoryView;
  page: number;
  categoryId: number | null;
};

type RawParams = Record<string, string | string[] | undefined>;

const idSchema = z.coerce.number().int().min(1);
const sortSchema = z.enum(["az", "za"]);
const viewSchema = z.enum(["card", "list"]);

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads the directory filters from the address, ignoring bad values. */
export function parseDirectoryFilters(raw: RawParams): DirectoryFilters {
  const sort = sortSchema.safeParse(first(raw.sort));
  const view = viewSchema.safeParse(first(raw.view));
  const page = idSchema.safeParse(first(raw.page));
  const category = idSchema.safeParse(first(raw.category));

  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    sort: sort.success ? sort.data : null,
    view: view.success ? view.data : "card",
    page: page.success ? page.data : 1,
    categoryId: category.success ? category.data : null,
  };
}

/** The query string for a set of filters, leaving out what is already default. */
export function buildDirectoryQuery(filters: DirectoryFilters) {
  const params = new URLSearchParams();

  if (filters.q) params.set("q", filters.q);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.view !== "card") params.set("view", filters.view);
  if (filters.categoryId) params.set("category", String(filters.categoryId));
  if (filters.page > 1) params.set("page", String(filters.page));

  const query = params.toString();

  return query ? `?${query}` : "";
}
