import { z } from "zod";
import type { SurveyFieldType } from "@/generated/prisma/enums";
import {
  buildCardMapping,
  cardSlots,
  mappingToSlotValues,
} from "./card-mapping";
import { fieldTypeInfo } from "./survey-field-types";
import {
  cardMappingSchema,
  fieldKeySchema,
  fieldValidationSchema,
  surveyFieldTypeSchema,
} from "./survey-schemas";

/** The frozen copy of a survey stored in each published version. */
export const surveyDefinitionSchema = z.object({
  title: z.string(),
  introText: z.string(),
  deadlineText: z.string().nullable(),
  contactName: z.string().nullable(),
  contactEmail: z.string().nullable(),
  closingMessage: z.string(),
  termsText: z.string(),
  cardMapping: cardMappingSchema,
  fields: z.array(
    z.object({
      key: fieldKeySchema,
      type: surveyFieldTypeSchema,
      label: z.string(),
      helperText: z.string().nullable(),
      placeholder: z.string().nullable(),
      required: z.boolean(),
      allowOther: z.boolean(),
      allowNA: z.boolean(),
      validation: fieldValidationSchema.nullable(),
      options: z.array(z.object({ label: z.string(), value: z.string() })),
    }),
  ),
});

export type SurveyDefinition = z.infer<typeof surveyDefinitionSchema>;

/** A survey with its fields in display order, as loaded from the database. */
export type SurveyRecord = {
  title: string;
  introText: string;
  deadlineText: string | null;
  contactName: string | null;
  contactEmail: string | null;
  closingMessage: string;
  termsText: string;
  cardMapping: unknown;
  fields: {
    key: string;
    type: SurveyFieldType;
    label: string;
    helperText: string | null;
    placeholder: string | null;
    required: boolean;
    allowOther: boolean;
    allowNA: boolean;
    validation: unknown;
    options: { label: string; value: string }[];
  }[];
};

export type BuildDefinitionResult =
  | { ok: true; definition: SurveyDefinition }
  | { ok: false; problems: string[] };

/**
 * Builds the definition to store when publishing, or lists what must be fixed
 * first. A published survey always has questions and a complete card mapping.
 */
export function buildSurveyDefinition(
  survey: SurveyRecord,
): BuildDefinitionResult {
  const problems: string[] = [];
  const questions = survey.fields.filter(
    (field) => field.type !== "SECTION_HEADING",
  );

  if (questions.length === 0) {
    problems.push("Add at least one question in the Fields tab.");
  }

  for (const field of survey.fields) {
    if (fieldTypeInfo[field.type].hasOptions && field.options.length === 0) {
      problems.push(`"${field.label}" needs at least one option.`);
    }
  }

  if (
    survey.fields.some((field) => field.type === "TERMS_ACKNOWLEDGEMENT") &&
    survey.termsText.trim() === ""
  ) {
    problems.push(
      "Add the terms and conditions text in Settings, or remove the terms field.",
    );
  }

  const mapping = buildCardMapping(
    mappingToSlotValues(survey.cardMapping),
    survey.fields,
  );

  if (!mapping.ok) {
    for (const slot of cardSlots) {
      const error = mapping.errors[slot.id];

      if (error) problems.push(`Card tab, ${slot.label}: ${error}.`);
    }
  }

  if (problems.length > 0 || !mapping.ok) return { ok: false, problems };

  const parsed = surveyDefinitionSchema.safeParse({
    title: survey.title,
    introText: survey.introText,
    deadlineText: survey.deadlineText,
    contactName: survey.contactName,
    contactEmail: survey.contactEmail,
    closingMessage: survey.closingMessage,
    termsText: survey.termsText,
    cardMapping: mapping.mapping,
    fields: survey.fields.map((field) => {
      const validation = fieldValidationSchema.safeParse(field.validation);

      return {
        key: field.key,
        type: field.type,
        label: field.label,
        helperText: field.helperText,
        placeholder: field.placeholder,
        required: field.required,
        allowOther: field.allowOther,
        allowNA: field.allowNA,
        validation: validation.success ? validation.data : null,
        options: field.options.map(({ label, value }) => ({ label, value })),
      };
    }),
  });

  if (!parsed.success) {
    return { ok: false, problems: ["The survey definition is not valid."] };
  }

  return { ok: true, definition: parsed.data };
}

/** JSON with sorted keys, so two equal definitions always compare equal. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }

  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(",")}}`;
  }

  return JSON.stringify(value) ?? "null";
}
