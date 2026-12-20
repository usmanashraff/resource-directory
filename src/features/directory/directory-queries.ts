import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import {
  displayDataSchema,
  type DisplayData,
} from "@/features/resource/resource-data";
import { surveyDefinitionSchema } from "@/features/survey/survey-definition";
import type { StoredAnswers } from "@/features/survey/response-display";
import { getImageUrl } from "@/lib/storage";
import {
  directoryPageSize,
  type DirectoryFilters,
  type Location,
} from "./directory-filters";

export type DirectoryItem = {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  website: string | null;
  imageUrl: string;
  categories: string[];
  displayData: DisplayData;
  /** Kilometres from the visitor, when they shared their position. */
  distanceKm: number | null;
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

  if (filters.location) {
    // Resources without a position cannot be placed, so they are left out of a
    // distance listing only.
    conditions.push(
      Prisma.sql`r."latitude" IS NOT NULL AND r."longitude" IS NOT NULL`,
    );
  }

  return Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
}

/**
 * Sort A-Z or Z-A when asked. Otherwise a daily random order: a hash of the
 * id and the UTC date, so it is the same all day for everyone, changes at
 * midnight, and the id breaks ties so paging never repeats or skips a row.
 */
/** Great-circle distance in kilometres between the visitor and a resource. */
function buildDistance({ lat, lng }: Location) {
  return Prisma.sql`(6371 * 2 * asin(sqrt(least(1,
    power(sin(radians(r."latitude" - ${lat}) / 2), 2)
    + cos(radians(${lat})) * cos(radians(r."latitude"))
    * power(sin(radians(r."longitude" - ${lng}) / 2), 2)
  ))))`;
}

function buildOrder(filters: DirectoryFilters) {
  if (filters.location) {
    const direction =
      filters.near === "farthest" ? Prisma.sql`DESC` : Prisma.sql`ASC`;

    return Prisma.sql`ORDER BY ${buildDistance(filters.location)} ${direction}, r."id" ASC`;
  }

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

  const distance = filters.location
    ? buildDistance(filters.location)
    : Prisma.sql`NULL::float8`;

  const [counts, idRows] = await Promise.all([
    prisma.$queryRaw<{ total: number }[]>`
      SELECT count(*)::int AS total FROM "Resource" r ${where}`,
    prisma.$queryRaw<{ id: number; distance: number | null }[]>`
      SELECT r."id", ${distance} AS distance FROM "Resource" r ${where} ${order}
      LIMIT ${directoryPageSize} OFFSET ${offset}`,
  ]);

  const total = counts[0]?.total ?? 0;
  const ids = idRows.map((row) => row.id);
  const distances = new Map(idRows.map((row) => [row.id, row.distance]));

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
      distanceKm: distances.get(id) ?? null,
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

/**
 * Every answer behind one resource, for the Read more drawer. Like the list,
 * it only ever finds an active resource, and it returns nothing that
 * identifies the respondent.
 */
export async function getDirectoryDetail(id: number) {
  const row = await prisma.resource.findFirst({
    where: { id, isActive: true },
    select: {
      name: true,
      imagePath: true,
      categories: {
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      },
      response: {
        select: {
          answers: true,
          version: { select: { definition: true } },
        },
      },
    },
  });

  if (!row) return null;

  const definition = surveyDefinitionSchema.safeParse(
    row.response.version.definition,
  );

  if (!definition.success) return null;

  return {
    name: row.name,
    imagePath: row.imagePath,
    categories: row.categories,
    answers: row.response.answers as StoredAnswers,
    definition: definition.data,
  };
}
