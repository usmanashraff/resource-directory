"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveAdmin } from "@/lib/admin-auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { surveySettingsSchema, surveyTitleSchema } from "./survey-schemas";

const surveyIdSchema = z.number().int().positive();
const createSurveyInputSchema = z.object({ title: surveyTitleSchema });

const notSignedIn = "Your session has expired. Sign in again.";

export async function createSurveyAction(
  input: unknown,
): Promise<ActionResult<{ id: number }>> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const parsed = createSurveyInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Enter a valid title");
  }

  const survey = await prisma.survey.create({
    data: { title: parsed.data.title, status: "DRAFT", cardMapping: {} },
    select: { id: true },
  });

  revalidatePath("/admin/surveys");
  return ok({ id: survey.id });
}

export async function duplicateSurveyAction(
  surveyId: unknown,
): Promise<ActionResult<{ id: number }>> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = surveyIdSchema.safeParse(surveyId);

  if (!id.success) return fail("Survey not found");

  const source = await prisma.survey.findUnique({
    where: { id: id.data },
    include: {
      fields: {
        orderBy: { sortOrder: "asc" },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  if (!source) return fail("Survey not found");

  const copy = await prisma.survey.create({
    data: {
      title: `${source.title} (copy)`.slice(0, 150),
      introText: source.introText,
      deadlineText: source.deadlineText,
      contactName: source.contactName,
      contactEmail: source.contactEmail,
      closingMessage: source.closingMessage,
      termsText: source.termsText,
      status: "DRAFT",
      cardMapping: source.cardMapping ?? {},
      fields: {
        create: source.fields.map((field) => ({
          key: field.key,
          type: field.type,
          label: field.label,
          helperText: field.helperText,
          placeholder: field.placeholder,
          required: field.required,
          sortOrder: field.sortOrder,
          allowOther: field.allowOther,
          allowNA: field.allowNA,
          validation: field.validation ?? undefined,
          options: {
            create: field.options.map((option) => ({
              label: option.label,
              value: option.value,
              sortOrder: option.sortOrder,
            })),
          },
        })),
      },
    },
    select: { id: true },
  });

  revalidatePath("/admin/surveys");
  return ok({ id: copy.id });
}

export async function deleteSurveyAction(
  surveyId: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = surveyIdSchema.safeParse(surveyId);

  if (!id.success) return fail("Survey not found");

  const { count } = await prisma.survey.deleteMany({ where: { id: id.data } });

  if (count === 0) return fail("Survey not found");

  revalidatePath("/admin/surveys");
  return ok(null);
}

export async function updateSurveySettingsAction(
  surveyId: unknown,
  input: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = surveyIdSchema.safeParse(surveyId);

  if (!id.success) return fail("Survey not found");

  const parsed = surveySettingsSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");

      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }

    return fail("Check the highlighted fields", fieldErrors);
  }

  try {
    await prisma.survey.update({ where: { id: id.data }, data: parsed.data });
  } catch {
    return fail("Survey not found");
  }

  revalidatePath("/admin/surveys");
  revalidatePath(`/admin/surveys/${id.data}`);
  return ok(null);
}
