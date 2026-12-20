import {
  daysOfWeek,
  getOtherKey,
  naValue,
  otherValue,
  type SurveyRenderField,
} from "./survey-answers";
import { fieldTypeInfo } from "./survey-field-types";

/** What a respondent answered, in words a person can read. */
export type ResolvedAnswer =
  { kind: "empty" } | { kind: "na" } | { kind: "values"; values: string[] };

export type StoredAnswers = Record<string, unknown>;

/** "14:30" becomes "2:30 PM". Anything else is returned unchanged. */
export function formatTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);

  if (!match) return value;

  const hours = Number(match[1]);
  const suffix = hours >= 12 ? "PM" : "AM";

  return `${hours % 12 === 0 ? 12 : hours % 12}:${match[2]} ${suffix}`;
}

function toList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }

  return typeof value === "string" ? [value] : [];
}

/**
 * Reads one answer from a stored response: option values become their
 * labels, "Other" becomes what was typed, and N/A is reported as such.
 */
export function resolveAnswer(
  field: SurveyRenderField,
  answers: StoredAnswers,
): ResolvedAnswer {
  const value = answers[field.key];

  if (field.type === "TERMS_ACKNOWLEDGEMENT") {
    return value === true
      ? { kind: "values", values: ["Agreed"] }
      : { kind: "empty" };
  }

  const items = toList(value).map((item) => item.trim());
  const given = items.filter((item) => item !== "");

  if (given.length === 0) return { kind: "empty" };
  if (given.includes(naValue)) return { kind: "na" };

  if (fieldTypeInfo[field.type].hasOptions || field.type === "DAY_OF_WEEK") {
    const choices = field.type === "DAY_OF_WEEK" ? daysOfWeek : field.options;
    const labels = given.map((item) => {
      if (item === otherValue) {
        const other = answers[getOtherKey(field.key)];

        return typeof other === "string" && other.trim() !== ""
          ? other.trim()
          : "Other";
      }

      return choices.find((choice) => choice.value === item)?.label ?? item;
    });

    return { kind: "values", values: labels };
  }

  if (field.type === "TIME") {
    return { kind: "values", values: given.map(formatTime) };
  }

  return { kind: "values", values: given };
}

/** The answer as one line of text, or null when there is none to show. */
export function getAnswerText(
  field: SurveyRenderField,
  answers: StoredAnswers,
): string | null {
  const resolved = resolveAnswer(field, answers);

  return resolved.kind === "values" ? resolved.values.join(", ") : null;
}

type SummarySource = {
  cardMapping: { title: string[]; category: string };
  fields: SurveyRenderField[];
};

/** The name and categories used to recognise a response in a list. */
export function getResponseSummary(
  definition: SummarySource,
  answers: StoredAnswers,
) {
  const byKey = new Map(definition.fields.map((field) => [field.key, field]));
  let title = "";

  for (const key of definition.cardMapping.title) {
    const field = byKey.get(key);
    const text = field ? getAnswerText(field, answers) : null;

    if (text) {
      title = text;
      break;
    }
  }

  const categoryField = byKey.get(definition.cardMapping.category);
  const categoryAnswer = categoryField
    ? resolveAnswer(categoryField, answers)
    : null;

  return {
    title: title || "Untitled response",
    categories: categoryAnswer?.kind === "values" ? categoryAnswer.values : [],
  };
}
