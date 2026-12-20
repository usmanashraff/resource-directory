import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { displayDataSchema } from "./resource-data";
import { resourcePageSize, type ResourceFilters } from "./resource-filters";

export type ResourceListItem = {
  id: number;
  name: string;
  address: string;
  isActive: boolean;
  categories: string[];
  hasLocation: boolean;
  createdAt: Date;
};

/** Makes % and _ in a search plain characters instead of wildcards. */
function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (character) => `\\${character}`);
}

function buildWhere(filters: ResourceFilters): Prisma.ResourceWhereInput {
  const where: Prisma.ResourceWhereInput = {};

  if (filters.q) {
    const text = escapeLike(filters.q);

    where.OR = [
      { name: { contains: text, mode: "insensitive" } },
      { address: { contains: text, mode: "insensitive" } },
      {
        categories: {
          some: { name: { contains: text, mode: "insensitive" } },
        },
      },
    ];
  }

  if (filters.categoryId) {
    where.categories = { some: { id: filters.categoryId } };
  }

  return where;
}

export async function listResources(filters: ResourceFilters) {
  const where = buildWhere(filters);

  const [total, rows] = await Promise.all([
    prisma.resource.count({ where }),
    prisma.resource.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (filters.page - 1) * resourcePageSize,
      take: resourcePageSize,
      select: {
        id: true,
        name: true,
        address: true,
        isActive: true,
        latitude: true,
        createdAt: true,
        categories: { select: { name: true }, orderBy: { name: "asc" } },
      },
    }),
  ]);

  const items: ResourceListItem[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    address: row.address,
    isActive: row.isActive,
    categories: row.categories.map((category) => category.name),
    hasLocation: row.latitude !== null,
    createdAt: row.createdAt,
  }));

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / resourcePageSize)),
  };
}

export function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function getResourceForEdit(id: number) {
  const row = await prisma.resource.findUnique({
    where: { id },
    select: {
      id: true,
      responseId: true,
      name: true,
      address: true,
      phone: true,
      website: true,
      latitude: true,
      longitude: true,
      isActive: true,
      displayData: true,
      response: { select: { surveyId: true } },
      categories: { select: { id: true } },
    },
  });

  if (!row) return null;

  const displayData = displayDataSchema.safeParse(row.displayData);

  return {
    id: row.id,
    responseId: row.responseId,
    surveyId: row.response.surveyId,
    name: row.name,
    address: row.address,
    phone: row.phone,
    website: row.website,
    latitude: row.latitude,
    longitude: row.longitude,
    isActive: row.isActive,
    categoryIds: row.categories.map((category) => category.id),
    displayData: displayData.success ? displayData.data : null,
  };
}

export type ResourceForEdit = NonNullable<
  Awaited<ReturnType<typeof getResourceForEdit>>
>;
