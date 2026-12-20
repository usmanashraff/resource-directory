import { z } from "zod";

export const responsePageSize = 10;

const statusSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]);

export type ResponseFilters = {
  q: string;
  status: z.infer<typeof statusSchema> | null;
  page: number;
};

/** Reads the address bar of the responses page. Bad values fall back. */
export function parseResponseFilters(
  raw: Record<string, string | string[] | undefined>,
): ResponseFilters {
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;

  const status = statusSchema.safeParse(first(raw.status));
  const page = z.coerce.number().int().min(1).safeParse(first(raw.page));

  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    status: status.success ? status.data : null,
    page: page.success ? page.data : 1,
  };
}
