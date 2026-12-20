import { z } from "zod";

export const analyticsActions = ["filter", "search", "view"] as const;

/** What the public site sends when a visitor uses a category. */
export const categoryEventSchema = z.object({
  action: z.enum(analyticsActions),
  categoryIds: z
    .array(z.number().int().positive())
    .min(1)
    .max(5)
    .transform((ids) => [...new Set(ids)]),
});

export type CategoryEventInput = z.input<typeof categoryEventSchema>;
