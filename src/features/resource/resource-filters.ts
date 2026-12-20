import { z } from "zod";

export const resourcePageSize = 10;

export type ResourceFilters = {
  q: string;
  categoryId: number | null;
  page: number;
  /** The resource open in the edit sheet, if any. */
  edit: number | null;
};

type RawParams = Record<string, string | string[] | undefined>;

const idSchema = z.coerce.number().int().min(1);

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads the resources page filters from the address, ignoring bad values. */
export function parseResourceFilters(raw: RawParams): ResourceFilters {
  const category = idSchema.safeParse(first(raw.category));
  const page = idSchema.safeParse(first(raw.page));
  const edit = idSchema.safeParse(first(raw.edit));

  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    categoryId: category.success ? category.data : null,
    page: page.success ? page.data : 1,
    edit: edit.success ? edit.data : null,
  };
}

/** The query string for a set of filters, empty when none are set. */
export function buildResourcesQuery(filters: ResourceFilters) {
  const params = new URLSearchParams();

  if (filters.q) params.set("q", filters.q);
  if (filters.categoryId) params.set("category", String(filters.categoryId));
  if (filters.page > 1) params.set("page", String(filters.page));
  if (filters.edit) params.set("edit", String(filters.edit));

  const query = params.toString();

  return query ? `?${query}` : "";
}
