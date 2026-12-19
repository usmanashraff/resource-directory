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
