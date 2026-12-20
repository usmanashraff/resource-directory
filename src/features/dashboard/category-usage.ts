import { prisma } from "@/lib/prisma";
import type { DateRange } from "./date-range";

/** More bars than this are unreadable, so the rest are left off. */
export const maxCategoryBars = 20;

export type CategoryUsage = { name: string; count: number };

/**
 * How often each category was used in the period, most used first. Names
 * that tie are in alphabetical order so the chart does not shuffle.
 */
export async function getCategoryUsage(
  range: DateRange,
): Promise<{ items: CategoryUsage[]; total: number; hiddenCount: number }> {
  const rows = await prisma.analyticsEvent.groupBy({
    by: ["categoryName"],
    where: {
      createdAt: {
        ...(range.start ? { gte: range.start } : {}),
        ...(range.end ? { lt: range.end } : {}),
      },
    },
    _count: { _all: true },
  });

  const all = rows
    .map((row) => ({ name: row.categoryName, count: row._count._all }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    items: all.slice(0, maxCategoryBars),
    total: all.reduce((sum, item) => sum + item.count, 0),
    hiddenCount: Math.max(0, all.length - maxCategoryBars),
  };
}
