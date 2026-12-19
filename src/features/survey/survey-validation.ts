import { z } from "zod";
import {
  countWords,
  daysOfWeek,
  getOtherKey,
  naValue,
  otherValue,
  readValidation,
  type AnswerValues,
  type SurveyRenderField,
} from "./survey-answers";
import { fieldTypeInfo } from "./survey-field-types";

/** What is sent for one field: text, selected options or a checkbox. */
export type SubmittedValue = string | string[] | boolean;
export type SubmittedValues = Record<string, SubmittedValue>;

const maxShortText = 500;
const maxLongText = 5000;
const maxOtherText = 200;
const maxEmail = 254;
const maxUrl = 2000;
const zipPattern = /^\d{5}(-\d{4})?$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const phonePattern = /^[+()\-.\s\d]{7,25}$/;

const submittedValueSchema = z.union([
  z.string(),
  z.array(z.string()),
  z.boolean(),
]);

/**
 * Turns what the form holds into what is validated and sent. A chosen file
 * becomes `true`, because files travel separately from the answers.
 */
export function toSubmittedValues(values: AnswerValues): SubmittedValues {
  const result: SubmittedValues = {};

  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined) continue;

    if (typeof value === "object" && !Array.isArray(value)) {
      // A chosen file: it travels separately, so only note that one exists.
      result[key] = true;
    } else {
      result[key] = value;
    }
  }

  return result;
}

function isEmpty(value: SubmittedValue | undefined) {
  if (value === undefined || value === false) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;

  return false;
}

function getText(value: SubmittedValue | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function checkText(field: SurveyRenderField, text: string): string | null {
  const rules = readValidation(field.validation);
  const limit =
    rules.maxLength ??
    (field.type === "LONG_TEXT" ? maxLongText : maxShortText);

  if (text.length > limit) return `Use ${limit} characters or fewer`;

  if (rules.minLength && text.length < rules.minLength) {
    return `Use at least ${rules.minLength} characters`;
  }

  if (
    field.type === "LONG_TEXT" &&
    rules.wordLimit &&
    countWords(text) > rules.wordLimit
  ) {
    return `Use ${rules.wordLimit} words or fewer`;
  }

  if (field.type === "SHORT_TEXT" && rules.format === "usZip") {
    return zipPattern.test(text) ? null : "Enter a ZIP code like 12345";
  }

  return null;
}

function checkNumber(field: SurveyRenderField, text: string): string | null {
  const rules = readValidation(field.validation);
  const number = Number(text);

  if (text.length > 30 || !Number.isFinite(number)) return "Enter a number";

  if (rules.min !== undefined && number < rules.min) {
    return `Enter ${rules.min} or more`;
  }

  if (rules.max !== undefined && number > rules.max) {
    return `Enter ${rules.max} or less`;
  }

  return null;
}

function checkPhone(text: string): string | null {
  const digits = text.replace(/\D/g, "");

  return phonePattern.test(text) && digits.length >= 7 && digits.length <= 15
    ? null
    : "Enter a phone number";
}

function checkUrl(text: string): string | null {
  if (text.length > maxUrl) return "Enter a shorter web address";

  try {
    const url = new URL(text);

    if (url.protocol === "http:" || url.protocol === "https:") return null;
  } catch {
    // Falls through to the message below.
  }

  return "Enter a full web address starting with http:// or https://";
}

function getAllowedValues(field: SurveyRenderField) {
  const base = (field.type === "DAY_OF_WEEK" ? daysOfWeek : field.options).map(
    (option) => option.value,
  );

  if (field.allowOther) base.push(otherValue);
  if (field.allowNA) base.push(naValue);

  return new Set(base);
}

function checkChoices(
  field: SurveyRenderField,
  chosen: string[],
  values: SubmittedValues,
): string | null {
  const allowed = getAllowedValues(field);

  if (chosen.some((item) => !allowed.has(item))) return "Choose a valid option";
  if (new Set(chosen).size !== chosen.length) return "Choose a valid option";

  if (chosen.includes(naValue) && chosen.length > 1) {
    return "N/A cannot be combined with other choices";
  }

  if (chosen.includes(otherValue)) {
    const other = getText(values[getOtherKey(field.key)]);

    if (other === "") return "Please specify";
    if (other.length > maxOtherText) {
      return `Use ${maxOtherText} characters or fewer`;
    }
  }

  return null;
}

/** The message for one field, or null when its answer is acceptable. */
function checkField(
  field: SurveyRenderField,
  values: SubmittedValues,
): string | null {
  if (field.type === "SECTION_HEADING") return null;

  const value = values[field.key];
  const info = fieldTypeInfo[field.type];

  if (field.type === "TERMS_ACKNOWLEDGEMENT") {
    // Agreeing is the point of this field, so it is always required.
    return value === true ? null : "You must agree to continue";
  }

  if (field.type === "IMAGE_UPLOAD") {
    if (value !== undefined && typeof value !== "boolean") {
      return "Choose an image file";
    }

    return field.required && value !== true ? "Choose an image" : null;
  }

  if (isEmpty(value)) return field.required ? "This field is required" : null;

  // Past this point there is an answer; keep to the shapes each type allows.
  if (info.hasOptions || field.type === "DAY_OF_WEEK") {
    if (field.type === "MULTI_SELECT") {
      return Array.isArray(value)
        ? checkChoices(field, value, values)
        : "Choose a valid option";
    }

    return typeof value === "string"
      ? checkChoices(field, [value.trim()], values)
      : "Choose a valid option";
  }

  if (typeof value !== "string") return "Enter a valid answer";

  const text = value.trim();

  if (text === naValue) return field.allowNA ? null : "Enter a valid answer";

  switch (field.type) {
    case "SHORT_TEXT":
    case "LONG_TEXT":
      return checkText(field, text);
    case "NUMBER":
      return checkNumber(field, text);
    case "EMAIL":
      return text.length <= maxEmail && z.email().safeParse(text).success
        ? null
        : "Enter an email address";
    case "PHONE":
      return checkPhone(text);
    case "URL":
      return checkUrl(text);
    case "TIME":
      return timePattern.test(text) ? null : "Enter a time";
    default:
      return null;
  }
}

/**
 * Builds the schema that checks a submission against a survey definition.
 * The browser and the server both use it, so the rules cannot drift apart.
 * Each issue's path is the key of the field it belongs to.
 */
export function buildSubmissionSchema(fields: SurveyRenderField[]) {
  return z
    .record(z.string(), submittedValueSchema)
    .superRefine((values, context) => {
      for (const field of fields) {
        const message = checkField(field, values);

        if (message) {
          context.addIssue({ code: "custom", message, path: [field.key] });
        }
      }
    });
}

/** Keeps only the answers the survey asks for, trimmed and without blanks. */
function normalizeAnswers(
  fields: SurveyRenderField[],
  values: SubmittedValues,
): SubmittedValues {
  const answers: SubmittedValues = {};

  for (const field of fields) {
    // Headings have no answer and an image is stored on its own.
    if (field.type === "SECTION_HEADING" || field.type === "IMAGE_UPLOAD") {
      continue;
    }

    const value = values[field.key];

    if (isEmpty(value)) continue;

    if (Array.isArray(value)) {
      answers[field.key] = value;
    } else if (typeof value === "string") {
      answers[field.key] = value.trim();
    } else {
      answers[field.key] = value;
    }

    const chose = Array.isArray(value)
      ? value.includes(otherValue)
      : value === otherValue;

    if (chose) {
      answers[getOtherKey(field.key)] = getText(values[getOtherKey(field.key)]);
    }
  }

  return answers;
}

export type SubmissionResult =
  | { ok: true; answers: SubmittedValues }
  | { ok: false; errors: Record<string, string> };

/** Checks a submission and returns clean answers or one message per field. */
export function validateSubmission(
  fields: SurveyRenderField[],
  input: unknown,
): SubmissionResult {
  const parsed = buildSubmissionSchema(fields).safeParse(input);

  if (!parsed.success) {
    const errors: Record<string, string> = {};

    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");

      if (!(key in errors)) errors[key] = issue.message;
    }

    return { ok: false, errors };
  }

  return { ok: true, answers: normalizeAnswers(fields, parsed.data) };
}
