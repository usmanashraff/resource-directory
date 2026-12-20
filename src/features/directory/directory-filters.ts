import { z } from "zod";

export const directoryPageSize = 10;

export type DirectorySort = "az" | "za";
export type DirectoryView = "card" | "list";
export type DirectoryNear = "nearest" | "farthest";

export type Location = { lat: number; lng: number };

export type DirectoryFilters = {
  q: string;
  /** A-Z or Z-A. Without one, the daily random order is used. */
  sort: DirectorySort | null;
  view: DirectoryView;
  page: number;
  categoryId: number | null;
  /** The visitor's position, read from the address and never stored. */
  location: Location | null;
  near: DirectoryNear;
  /** The resource open in the Read more drawer, if any. */
  more: number | null;
};

type RawParams = Record<string, string | string[] | undefined>;

const idSchema = z.coerce.number().int().min(1);
const sortSchema = z.enum(["az", "za"]);
const viewSchema = z.enum(["card", "list"]);
const nearSchema = z.enum(["nearest", "farthest"]);
const latSchema = z.coerce.number().min(-90).max(90);
const lngSchema = z.coerce.number().min(-180).max(180);

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** Reads the directory filters from the address, ignoring bad values. */
export function parseDirectoryFilters(raw: RawParams): DirectoryFilters {
  const sort = sortSchema.safeParse(first(raw.sort));
  const view = viewSchema.safeParse(first(raw.view));
  const page = idSchema.safeParse(first(raw.page));
  const category = idSchema.safeParse(first(raw.category));

  const lat = latSchema.safeParse(first(raw.lat));
  const lng = lngSchema.safeParse(first(raw.lng));
  const near = nearSchema.safeParse(first(raw.near));
  const more = idSchema.safeParse(first(raw.more));
  // A position needs both numbers. Missing or empty values are not zero.
  const hasLocation =
    lat.success && lng.success && !!first(raw.lat) && !!first(raw.lng);

  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    // Sorting by distance replaces sorting by name, so only one is ever active.
    sort: sort.success && !hasLocation ? sort.data : null,
    view: view.success ? view.data : "card",
    page: page.success ? page.data : 1,
    categoryId: category.success ? category.data : null,
    location: hasLocation ? { lat: lat.data, lng: lng.data } : null,
    near: near.success ? near.data : "nearest",
    more: more.success ? more.data : null,
  };
}

/** The query string for a set of filters, leaving out what is already default. */
export function buildDirectoryQuery(filters: DirectoryFilters) {
  const params = new URLSearchParams();

  if (filters.q) params.set("q", filters.q);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.view !== "card") params.set("view", filters.view);
  if (filters.categoryId) params.set("category", String(filters.categoryId));
  if (filters.location) {
    params.set("lat", String(filters.location.lat));
    params.set("lng", String(filters.location.lng));
    if (filters.near !== "nearest") params.set("near", filters.near);
  }
  if (filters.more) params.set("more", String(filters.more));
  if (filters.page > 1) params.set("page", String(filters.page));

  const query = params.toString();

  return query ? `?${query}` : "";
}
