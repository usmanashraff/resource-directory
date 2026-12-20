import { z } from "zod";
import {
  getAnswerText,
  getResponseSummary,
  resolveAnswer,
  type StoredAnswers,
} from "@/features/survey/response-display";
import type { SurveyDefinition } from "@/features/survey/survey-definition";

const maxNameLength = 200;
const maxCategoryLength = 100;

/**
 * The card text of a resource, worked out once when it is approved. Hours and
 * the time zone keep their stored values so the home page can tell whether a
 * place is open; the rest is already worded for people.
 */
export const displayDataSchema = z.object({
  description: z.array(z.string()),
  hours: z
    .object({
      startDay: z.string(),
      endDay: z.string(),
      startTime: z.string(),
      endTime: z.string(),
    })
    .nullable(),
  timeZone: z.object({ value: z.string(), label: z.string() }).nullable(),
  ageRange: z.array(z.string()),
  waitTime: z.string().nullable(),
});

export type DisplayData = z.infer<typeof displayDataSchema>;

export type ResourceDraft = {
  name: string;
  address: string;
  phone: string | null;
  website: string | null;
  imagePath: string | null;
  categories: string[];
  displayData: DisplayData;
};

export type ResourceDraftResult =
  { ok: true; draft: ResourceDraft } | { ok: false; error: string };

/**
 * Makes the resource that an approved response becomes, using the survey's
 * card mapping to find each part among the answers.
 */
export function buildResourceDraft(
  definition: SurveyDefinition,
  answers: StoredAnswers,
  imagePath: string | null,
): ResourceDraftResult {
  const mapping = definition.cardMapping;
  const byKey = new Map(definition.fields.map((field) => [field.key, field]));

  const text = (key: string | undefined) => {
    const field = key ? byKey.get(key) : undefined;

    return field ? getAnswerText(field, answers) : null;
  };

  /** The stored value of a field, for values the app reads itself. */
  const raw = (key: string | undefined) => {
    const value = key ? answers[key] : undefined;

    return typeof value === "string" &&
      value.trim() !== "" &&
      !/^__/.test(value)
      ? value.trim()
      : null;
  };

  const name = getResponseSummary(definition, answers).title;
  const address = mapping.address
    .map((key) => text(key))
    .filter((part): part is string => part !== null)
    .join(", ");

  if (name === "Untitled response" || name.length > maxNameLength) {
    return {
      ok: false,
      error: "This response has no usable name, so it cannot be approved.",
    };
  }

  if (!address) {
    return {
      ok: false,
      error: "This response has no address, so it cannot be approved.",
    };
  }

  const categoryField = byKey.get(mapping.category);
  const categoryAnswer = categoryField
    ? resolveAnswer(categoryField, answers)
    : null;
  const categories =
    categoryAnswer?.kind === "values"
      ? [
          ...new Set(
            categoryAnswer.values
              .map((value) => value.trim().slice(0, maxCategoryLength))
              .filter((value) => value !== ""),
          ),
        ]
      : [];

  const website = text(mapping.website);
  const hours = mapping.hours
    ? {
        startDay: raw(mapping.hours.startDay),
        endDay: raw(mapping.hours.endDay),
        startTime: raw(mapping.hours.startTime),
        endTime: raw(mapping.hours.endTime),
      }
    : null;
  const timeZoneValue = raw(mapping.timeZone);
  const ageField = mapping.ageRange ? byKey.get(mapping.ageRange) : undefined;
  const ageAnswer = ageField ? resolveAnswer(ageField, answers) : null;

  return {
    ok: true,
    draft: {
      name,
      address,
      phone: text(mapping.phone),
      website: website && /^https?:\/\//i.test(website) ? website : null,
      imagePath,
      categories,
      displayData: {
        description: mapping.description
          .map((key) => text(key))
          .filter((line): line is string => line !== null),
        hours:
          hours &&
          hours.startDay &&
          hours.endDay &&
          hours.startTime &&
          hours.endTime
            ? {
                startDay: hours.startDay,
                endDay: hours.endDay,
                startTime: hours.startTime,
                endTime: hours.endTime,
              }
            : null,
        timeZone: timeZoneValue
          ? {
              value: timeZoneValue,
              label: text(mapping.timeZone) ?? timeZoneValue,
            }
          : null,
        ageRange: ageAnswer?.kind === "values" ? ageAnswer.values : [],
        waitTime: text(mapping.waitTime),
      },
    },
  };
}
