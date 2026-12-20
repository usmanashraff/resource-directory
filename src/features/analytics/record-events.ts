import { prisma } from "@/lib/prisma";
import type { categoryEventSchema } from "./event-schema";
import type { z } from "zod";

type CategoryEvent = z.output<typeof categoryEventSchema>;

const actionValues = {
  filter: "FILTER",
  search: "SEARCH",
  view: "VIEW",
} as const;

/**
 * Saves one row for each category that exists. The names come from the
 * database, never from the request, so the table cannot be filled with
 * made-up categories. Returns how many rows were written.
 */
export async function recordCategoryEvents({
  action,
  categoryIds,
}: CategoryEvent) {
  const categories = await prisma.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true },
  });

  if (categories.length === 0) return 0;

  const result = await prisma.analyticsEvent.createMany({
    data: categories.map((category) => ({
      action: actionValues[action],
      categoryId: category.id,
      categoryName: category.name,
    })),
  });

  return result.count;
}
