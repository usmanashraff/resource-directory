import type { SurveyFieldType } from "@/generated/prisma/enums";
import { fieldValidationSchema, type FieldValidation } from "./survey-schemas";

/** Stored in place of an option value when the respondent picks "Other". */
export const otherValue = "__other__";
/** Stored when the respondent marks a field as not applicable. */
export const naValue = "__na__";

/** A field as the form renderer needs it, for the preview and public form. */
export type SurveyRenderField = {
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
};

export type AnswerValue = string | string[] | boolean | File | null;
export type AnswerValues = Record<string, AnswerValue>;

export const daysOfWeek = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
].map((label) => ({ label, value: label.toLowerCase() }));

/** Where the text typed for an "Other" choice is kept. */
export function getOtherKey(fieldKey: string) {
  return `${fieldKey}__other`;
}

export function readValidation(raw: unknown): FieldValidation {
  const parsed = fieldValidationSchema.safeParse(raw ?? {});

  return parsed.success ? parsed.data : {};
}

export function countWords(text: string) {
  const trimmed = text.trim();

  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}
