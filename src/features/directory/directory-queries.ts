import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import {
  displayDataSchema,
  type DisplayData,
} from "@/features/resource/resource-data";
import { getImageUrl } from "@/lib/storage";
import { directoryPageSize, type DirectoryFilters } from "./directory-filters";

export type DirectoryItem = {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  website: string | null;
  imageUrl: string;
  categories: string[];
  displayData: DisplayData;
};

const emptyDisplayData: DisplayData = {
  description: [],
  hours: null,
  timeZone: null,
  ageRange: [],
  waitTime: null,
};

/** Makes % and _ in a search plain characters instead of wildcards. */
function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (character) => `\\${character}`);
}

/**
 * The conditions every public listing shares. Only active resources are ever
 * selected, so a hidden resource cannot reach a visitor by any route.
 */
function buildWhere(filters: DirectoryFilters) {
  const conditions: Prisma.Sql[] = [Prisma.sql`r."isActive" = true`];

  if (filters.q) {
    const like = `%${escapeLike(filters.q)}%`;

    conditions.push(Prisma.sql`(
      r."name" ILIKE ${like}
      OR r."address" ILIKE ${like}
      OR EXISTS (
        SELECT 1 FROM "_CategoryToResource" j
        JOIN "Category" c ON c."id" = j."A"
        WHERE j."B" = r."id" AND c."name" ILIKE ${like}
      )
    )`);
  }

  if (filters.categoryId) {
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "_CategoryToResource" j
      WHERE j."B" = r."id" AND j."A" = ${filters.categoryId}
    )`);
  }

  return Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
}

/**
 * Sort A-Z or Z-A when asked. Otherwise a daily random order: a hash of the
 * id and the UTC date, so it is the same all day for everyone, changes at
 * midnight, and the id breaks ties so paging never repeats or skips a row.
 */
function buildOrder(filters: DirectoryFilters) {
  if (filters.sort === "az") {
    return Prisma.sql`ORDER BY lower(r."name") ASC, r."id" ASC`;
  }

  if (filters.sort === "za") {
    return Prisma.sql`ORDER BY lower(r."name") DESC, r."id" ASC`;
  }

  return Prisma.sql`ORDER BY md5(r."id"::text || to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD')) ASC, r."id" ASC`;
}

export async function listDirectory(filters: DirectoryFilters) {
  const where = buildWhere(filters);
  const order = buildOrder(filters);
  const offset = (filters.page - 1) * directoryPageSize;

  const [counts, idRows] = await Promise.all([
    prisma.$queryRaw<{ total: number }[]>`
      SELECT count(*)::int AS total FROM "Resource" r ${where}`,
    prisma.$queryRaw<{ id: number }[]>`
      SELECT r."id" FROM "Resource" r ${where} ${order}
      LIMIT ${directoryPageSize} OFFSET ${offset}`,
  ]);

  const total = counts[0]?.total ?? 0;
  const ids = idRows.map((row) => row.id);

  const rows = await prisma.resource.findMany({
    where: { id: { in: ids }, isActive: true },
    select: {
      id: true,
      name: true,
      address: true,
      phone: true,
      website: true,
      imagePath: true,
      displayData: true,
      categories: { select: { name: true }, orderBy: { name: "asc" } },
    },
  });

  const byId = new Map(rows.map((row) => [row.id, row]));
  const items: DirectoryItem[] = [];

  for (const id of ids) {
    const row = byId.get(id);

    if (!row) continue;

    const displayData = displayDataSchema.safeParse(row.displayData);

    items.push({
      id: row.id,
      name: row.name,
      address: row.address,
      phone: row.phone,
      website: row.website,
      imageUrl: getImageUrl(row.imagePath),
      categories: row.categories.map((category) => category.name),
      displayData: displayData.success ? displayData.data : emptyDisplayData,
    });
  }

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / directoryPageSize)),
  };
}

/** Categories that at least one visible resource has, for the filter. */
export function listDirectoryCategories() {
  return prisma.category.findMany({
    where: { resources: { some: { isActive: true } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
