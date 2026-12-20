import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { surveyDefinitionSchema } from "./survey-definition";
import { responsePageSize, type ResponseFilters } from "./response-filters";
import { getResponseSummary, type StoredAnswers } from "./response-display";

/** Makes text safe to use inside an ILIKE pattern. */
function toLikePattern(text: string) {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/** Ids of the survey's responses whose answers contain the search text. */
async function findMatchingIds(surveyId: number, text: string) {
  const rows = await prisma.$queryRaw<{ id: number }[]>(
    Prisma.sql`
      SELECT id FROM "SurveyResponse"
      WHERE "surveyId" = ${surveyId}
        AND answers::text ILIKE ${toLikePattern(text)}
    `,
  );

  return rows.map((row) => row.id);
}

export type ResponseListItem = {
  id: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  submittedAt: Date;
  title: string;
  categories: string[];
};

/** One page of a survey's responses, newest first, with the total count. */
export async function listResponses(
  surveyId: number,
  filters: ResponseFilters,
) {
  const where: Prisma.SurveyResponseWhereInput = { surveyId };

  if (filters.status) where.status = filters.status;

  if (filters.q) {
    where.id = { in: await findMatchingIds(surveyId, filters.q) };
  }

  const [total, rows] = await Promise.all([
    prisma.surveyResponse.count({ where }),
    prisma.surveyResponse.findMany({
      where,
      orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      skip: (filters.page - 1) * responsePageSize,
      take: responsePageSize,
      select: {
        id: true,
        status: true,
        submittedAt: true,
        answers: true,
        version: { select: { definition: true } },
      },
    }),
  ]);

  const items: ResponseListItem[] = rows.map((row) => {
    const definition = surveyDefinitionSchema.safeParse(row.version.definition);
    const summary = definition.success
      ? getResponseSummary(definition.data, row.answers as StoredAnswers)
      : { title: "Untitled response", categories: [] };

    return {
      id: row.id,
      status: row.status,
      submittedAt: row.submittedAt,
      ...summary,
    };
  });

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / responsePageSize)),
  };
}

/** How many responses a survey has in each status. */
export async function countResponsesByStatus(surveyId: number) {
  const groups = await prisma.surveyResponse.groupBy({
    by: ["status"],
    where: { surveyId },
    _count: { _all: true },
  });
  const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };

  for (const group of groups) counts[group.status] = group._count._all;

  return counts;
}

/** The id and title of a survey, or null when there is no such survey. */
export async function getSurveyTitle(surveyId: number) {
  return prisma.survey.findUnique({
    where: { id: surveyId },
    select: { id: true, title: true },
  });
}

/** One response with the version it was answered against, for review. */
export async function getResponseForReview(
  surveyId: number,
  responseId: number,
) {
  const row = await prisma.surveyResponse.findFirst({
    where: { id: responseId, surveyId },
    select: {
      id: true,
      status: true,
      submittedAt: true,
      answers: true,
      imagePath: true,
      reviewedAt: true,
      reviewNote: true,
      reviewedBy: { select: { name: true } },
      resource: { select: { id: true } },
      version: { select: { version: true, definition: true } },
    },
  });

  if (!row) return null;

  const definition = surveyDefinitionSchema.safeParse(row.version.definition);

  if (!definition.success) return null;

  return {
    id: row.id,
    status: row.status,
    submittedAt: row.submittedAt,
    answers: row.answers as StoredAnswers,
    imagePath: row.imagePath,
    reviewedAt: row.reviewedAt,
    reviewNote: row.reviewNote,
    reviewerName: row.reviewedBy?.name ?? null,
    resourceId: row.resource?.id ?? null,
    surveyVersion: row.version.version,
    definition: definition.data,
  };
}

export type ResponseForReview = NonNullable<
  Awaited<ReturnType<typeof getResponseForReview>>
>;
