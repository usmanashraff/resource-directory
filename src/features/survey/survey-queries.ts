import { prisma } from "@/lib/prisma";

export type SurveyListItem = Awaited<ReturnType<typeof listSurveys>>[number];

/** Surveys for the admin list, newest changes first. Headings are not counted. */
export async function listSurveys() {
  return prisma.survey.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      status: true,
      updatedAt: true,
      _count: {
        select: {
          fields: { where: { type: { not: "SECTION_HEADING" } } },
        },
      },
    },
  });
}

export type SurveyForEditor = NonNullable<
  Awaited<ReturnType<typeof getSurveyForEditor>>
>;

/** One survey with its fields and options in display order, or null. */
export async function getSurveyForEditor(id: number) {
  return prisma.survey.findUnique({
    where: { id },
    include: {
      fields: {
        orderBy: { sortOrder: "asc" },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      },
      versions: {
        orderBy: { version: "desc" },
        take: 1,
        select: { version: true, publishedAt: true, definition: true },
      },
    },
  });
}
