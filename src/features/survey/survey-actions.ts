"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveAdmin } from "@/lib/admin-auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import {
  buildCardMapping,
  cardSlots,
  emptySlotValues,
  removeKeyFromMapping,
} from "./card-mapping";
import { buildSurveyDefinition, canonicalJson } from "./survey-definition";
import { makeUnique, toFieldKey, toOptionValue } from "./survey-utils";
import {
  surveyFieldInputSchema,
  surveySettingsSchema,
  surveyTitleSchema,
} from "./survey-schemas";

const surveyIdSchema = z.number().int().positive();
const createSurveyInputSchema = z.object({ title: surveyTitleSchema });

const notSignedIn = "Your session has expired. Sign in again.";

/** Option rows to store, with a unique value for each option. */
function toOptionRows(options: { label: string; value?: string }[]) {
  const taken = new Set<string>();

  return options.map((option, index) => {
    const value = makeUnique(
      option.value || toOptionValue(option.label) || `option${index + 1}`,
      taken,
    );

    taken.add(value);
    return { label: option.label, value, sortOrder: index };
  });
}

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

  // Responses are kept for the people who gave them, so a survey with
  // responses cannot be deleted.
  const responses = await prisma.surveyResponse.count({
    where: { surveyId: id.data },
  });

  if (responses > 0) {
    return fail(
      "This survey has responses and cannot be deleted. Unpublish it instead.",
    );
  }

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

const fieldIdSchema = z.number().int().positive();

function collectFieldErrors(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".");

    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }

  return fieldErrors;
}

/** Give every field of a survey a sort order of 0, 1, 2... in the given order. */
async function saveFieldOrder(
  tx: Pick<typeof prisma, "surveyField">,
  orderedIds: number[],
) {
  for (const [index, fieldId] of orderedIds.entries()) {
    await tx.surveyField.update({
      where: { id: fieldId },
      data: { sortOrder: index },
    });
  }
}

export async function createFieldAction(
  surveyId: unknown,
  input: unknown,
): Promise<ActionResult<{ id: number }>> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = surveyIdSchema.safeParse(surveyId);

  if (!id.success) return fail("Survey not found");

  const parsed = surveyFieldInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "Check the highlighted fields",
      collectFieldErrors(parsed.error),
    );
  }

  const { options, ...data } = parsed.data;

  const created = await prisma.$transaction(async (tx) => {
    const existing = await tx.surveyField.findMany({
      where: { surveyId: id.data },
      select: { key: true, sortOrder: true },
    });

    const key = makeUnique(
      toFieldKey(data.label),
      new Set(existing.map((field) => field.key)),
    );
    const sortOrder =
      existing.reduce((max, field) => Math.max(max, field.sortOrder), -1) + 1;

    return tx.surveyField.create({
      data: {
        ...data,
        validation: data.validation ?? undefined,
        key,
        surveyId: id.data,
        sortOrder,
        options: { create: toOptionRows(options) },
      },
      select: { id: true },
    });
  });

  revalidatePath(`/admin/surveys/${id.data}`);
  return ok({ id: created.id });
}

export async function updateFieldAction(
  fieldId: unknown,
  input: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = fieldIdSchema.safeParse(fieldId);

  if (!id.success) return fail("Field not found");

  const parsed = surveyFieldInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(
      "Check the highlighted fields",
      collectFieldErrors(parsed.error),
    );
  }

  const { options, ...data } = parsed.data;

  const surveyId = await prisma.$transaction(async (tx) => {
    const field = await tx.surveyField.findUnique({
      where: { id: id.data },
      select: { surveyId: true },
    });

    if (!field) return null;

    await tx.surveyFieldOption.deleteMany({ where: { fieldId: id.data } });
    await tx.surveyField.update({
      where: { id: id.data },
      data: {
        ...data,
        validation: data.validation ?? Prisma.DbNull,
        options: { create: toOptionRows(options) },
      },
    });

    return field.surveyId;
  });

  if (surveyId === null) return fail("Field not found");

  revalidatePath(`/admin/surveys/${surveyId}`);
  return ok(null);
}

export async function deleteFieldAction(
  fieldId: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = fieldIdSchema.safeParse(fieldId);

  if (!id.success) return fail("Field not found");

  const surveyId = await prisma.$transaction(async (tx) => {
    const field = await tx.surveyField.findUnique({
      where: { id: id.data },
      select: {
        surveyId: true,
        key: true,
        survey: { select: { cardMapping: true } },
      },
    });

    if (!field) return null;

    await tx.surveyField.delete({ where: { id: id.data } });
    await tx.survey.update({
      where: { id: field.surveyId },
      data: {
        cardMapping: removeKeyFromMapping(field.survey.cardMapping, field.key),
      },
    });

    const remaining = await tx.surveyField.findMany({
      where: { surveyId: field.surveyId },
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });

    await saveFieldOrder(
      tx,
      remaining.map((item) => item.id),
    );

    return field.surveyId;
  });

  if (surveyId === null) return fail("Field not found");

  revalidatePath(`/admin/surveys/${surveyId}`);
  return ok(null);
}

export async function moveFieldAction(
  fieldId: unknown,
  direction: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = fieldIdSchema.safeParse(fieldId);
  const step = z.enum(["up", "down"]).safeParse(direction);

  if (!id.success || !step.success) return fail("Field not found");

  const surveyId = await prisma.$transaction(async (tx) => {
    const field = await tx.surveyField.findUnique({
      where: { id: id.data },
      select: { surveyId: true },
    });

    if (!field) return null;

    const ordered = await tx.surveyField.findMany({
      where: { surveyId: field.surveyId },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: { id: true },
    });
    const ids = ordered.map((item) => item.id);
    const from = ids.indexOf(id.data);
    const to = step.data === "up" ? from - 1 : from + 1;

    if (to >= 0 && to < ids.length) {
      [ids[from], ids[to]] = [ids[to], ids[from]];
      await saveFieldOrder(tx, ids);
    }

    return field.surveyId;
  });

  if (surveyId === null) return fail("Field not found");

  revalidatePath(`/admin/surveys/${surveyId}`);
  return ok(null);
}

const cardSlotValuesSchema = z.record(
  z.string(),
  z.array(z.string().max(64)).max(20),
);

export async function updateCardMappingAction(
  surveyId: unknown,
  input: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = surveyIdSchema.safeParse(surveyId);

  if (!id.success) return fail("Survey not found");

  const parsedInput = cardSlotValuesSchema.safeParse(input);

  if (!parsedInput.success) return fail("The card mapping is not valid");

  const fields = await prisma.surveyField.findMany({
    where: { surveyId: id.data },
    select: { key: true, type: true },
  });
  const values = emptySlotValues();

  for (const slot of cardSlots) {
    values[slot.id] = parsedInput.data[slot.id] ?? [];
  }

  const built = buildCardMapping(values, fields);

  if (!built.ok) return fail("Check the highlighted fields", built.errors);

  try {
    await prisma.survey.update({
      where: { id: id.data },
      data: { cardMapping: built.mapping },
    });
  } catch {
    return fail("Survey not found");
  }

  revalidatePath(`/admin/surveys/${id.data}`);
  return ok(null);
}

export async function publishSurveyAction(
  surveyId: unknown,
): Promise<ActionResult<{ version: number }>> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = surveyIdSchema.safeParse(surveyId);

  if (!id.success) return fail("Survey not found");

  const survey = await prisma.survey.findUnique({
    where: { id: id.data },
    include: {
      fields: {
        orderBy: { sortOrder: "asc" },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  if (!survey) return fail("Survey not found");

  const built = buildSurveyDefinition(survey);

  if (!built.ok) {
    return fail(
      "Fix these issues before publishing",
      undefined,
      built.problems,
    );
  }

  try {
    const version = await prisma.$transaction(async (tx) => {
      const latest = await tx.surveyVersion.findFirst({
        where: { surveyId: id.data },
        orderBy: { version: "desc" },
        select: { version: true, definition: true },
      });

      // Nothing changed since the last version: reuse it instead of adding a
      // copy. This also covers publishing again after an unpublish.
      if (
        latest &&
        canonicalJson(latest.definition) === canonicalJson(built.definition)
      ) {
        await tx.survey.update({
          where: { id: id.data },
          data: { status: "PUBLISHED" },
        });

        return latest.version;
      }

      const next = (latest?.version ?? 0) + 1;

      await tx.surveyVersion.create({
        data: {
          surveyId: id.data,
          version: next,
          definition: built.definition,
        },
      });
      await tx.survey.update({
        where: { id: id.data },
        data: { status: "PUBLISHED" },
      });

      return next;
    });

    revalidatePath("/admin/surveys");
    revalidatePath(`/admin/surveys/${id.data}`);
    return ok({ version });
  } catch {
    return fail("Publishing failed. Try again.");
  }
}

export async function unpublishSurveyAction(
  surveyId: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const id = surveyIdSchema.safeParse(surveyId);

  if (!id.success) return fail("Survey not found");

  const { count } = await prisma.survey.updateMany({
    where: { id: id.data, status: "PUBLISHED" },
    data: { status: "UNPUBLISHED" },
  });

  if (count === 0) return fail("This survey is not published");

  revalidatePath("/admin/surveys");
  revalidatePath(`/admin/surveys/${id.data}`);
  return ok(null);
}
