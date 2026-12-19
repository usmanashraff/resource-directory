"use server";

import { createHmac } from "node:crypto";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getClientIp } from "@/lib/client-ip";
import { prisma } from "@/lib/prisma";
import { surveyDefinitionSchema } from "./survey-definition";
import { validateSubmission } from "./survey-validation";

const idSchema = z.coerce.number().int().positive();
const maxAnswersLength = 100_000;

/** A one-way fingerprint of the sender, so the address itself is not stored. */
function hashSender(address: string) {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(address)
    .digest("hex");
}

const notAccepting = "This survey is no longer accepting responses.";

/**
 * Saves a respondent's answers as a pending response. The answers are checked
 * against the version the respondent was shown, not the latest one, so a
 * survey republished mid-way never rejects a valid submission.
 */
export async function submitSurveyAction(
  formData: FormData,
): Promise<ActionResult> {
  const surveyId = idSchema.safeParse(formData.get("surveyId"));
  const versionId = idSchema.safeParse(formData.get("versionId"));
  const rawAnswers = formData.get("answers");

  if (
    !surveyId.success ||
    !versionId.success ||
    typeof rawAnswers !== "string" ||
    rawAnswers.length > maxAnswersLength
  ) {
    return fail("The submission could not be read. Please try again.");
  }

  let answers: unknown;

  try {
    answers = JSON.parse(rawAnswers);
  } catch {
    return fail("The submission could not be read. Please try again.");
  }

  const version = await prisma.surveyVersion.findFirst({
    where: {
      id: versionId.data,
      surveyId: surveyId.data,
      survey: { status: "PUBLISHED" },
    },
    select: { definition: true },
  });

  const definition = surveyDefinitionSchema.safeParse(version?.definition);

  if (!definition.success) return fail(notAccepting);

  const result = validateSubmission(definition.data.fields, answers);

  if (!result.ok) {
    return fail("Please correct the highlighted questions.", result.errors);
  }

  await prisma.surveyResponse.create({
    data: {
      surveyId: surveyId.data,
      versionId: versionId.data,
      answers: result.answers,
      senderHash: hashSender(await getClientIp()),
    },
  });

  return ok(null);
}
