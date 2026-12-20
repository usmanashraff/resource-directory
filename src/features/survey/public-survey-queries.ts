import { prisma } from "@/lib/prisma";
import {
  surveyDefinitionSchema,
  type SurveyDefinition,
} from "./survey-definition";

export type PublishedSurvey = {
  surveyId: number;
  versionId: number;
  definition: SurveyDefinition;
};

/**
 * The latest published version of a survey, or null when the survey does not
 * exist or is not published. Respondents only ever see a published version,
 * never the draft being edited.
 */
export async function getPublishedSurvey(
  surveyId: number,
): Promise<PublishedSurvey | null> {
  const survey = await prisma.survey.findFirst({
    where: { id: surveyId, status: "PUBLISHED" },
    select: {
      id: true,
      versions: {
        orderBy: { version: "desc" },
        take: 1,
        select: { id: true, definition: true },
      },
    },
  });

  const latest = survey?.versions[0];

  if (!survey || !latest) return null;

  const definition = surveyDefinitionSchema.safeParse(latest.definition);

  if (!definition.success) return null;

  return {
    surveyId: survey.id,
    versionId: latest.id,
    definition: definition.data,
  };
}
