import type { PrismaClient } from "../src/generated/prisma/client";
import {
  cardMappingSchema,
  fieldKeySchema,
  fieldValidationSchema,
  type CardMapping,
} from "../src/features/survey/survey-schemas";
import { buildSurveyDefinition } from "../src/features/survey/survey-definition";
import {
  defaultCardMapping,
  defaultSurveyFields,
  defaultSurveyTexts,
  defaultSurveyTitle,
  type SeedOption,
} from "./seed-data/default-survey";

function toOptionValue(label: string) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeOption(option: SeedOption) {
  return typeof option === "string"
    ? { label: option, value: toOptionValue(option) }
    : option;
}

function getMappedKeys(mapping: CardMapping): string[] {
  const { hours, title, address, description, ...single } = mapping;

  return [
    ...title,
    ...address,
    ...description,
    ...(hours ? Object.values(hours) : []),
    ...Object.values(single).filter(
      (value): value is string => typeof value === "string",
    ),
  ];
}

function assertDefinitionIsConsistent(cardMapping: CardMapping) {
  const keys = defaultSurveyFields.map((field) => field.key);

  if (new Set(keys).size !== keys.length) {
    throw new Error("Default survey has duplicate field keys.");
  }

  for (const field of defaultSurveyFields) {
    fieldKeySchema.parse(field.key);

    if (field.validation) {
      fieldValidationSchema.parse(field.validation);
    }

    const values = (field.options ?? []).map(
      (option) => normalizeOption(option).value,
    );

    if (new Set(values).size !== values.length) {
      throw new Error(`Field "${field.key}" has duplicate option values.`);
    }
  }

  for (const key of getMappedKeys(cardMapping)) {
    if (!keys.includes(key)) {
      throw new Error(`Card mapping refers to unknown field "${key}".`);
    }
  }
}

/**
 * A published survey is read from its latest version, so give every published
 * survey without one a first version. Safe to repeat.
 */
async function publishMissingVersions(prisma: PrismaClient) {
  const surveys = await prisma.survey.findMany({
    where: { status: "PUBLISHED", versions: { none: {} } },
    include: {
      fields: {
        orderBy: { sortOrder: "asc" },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  for (const survey of surveys) {
    const built = buildSurveyDefinition(survey);

    if (!built.ok) {
      console.warn(
        `Survey "${survey.title}" has no version: ${built.problems.join(" ")}`,
      );
      continue;
    }

    await prisma.surveyVersion.create({
      data: { surveyId: survey.id, version: 1, definition: built.definition },
    });
    console.info(`Created version 1 of "${survey.title}".`);
  }
}

/**
 * Creates the default survey from Appendix A, but only when no survey exists
 * yet. Seeding again therefore never overwrites edits or creates a copy, even
 * if an admin has renamed or replaced the default survey.
 */
export async function seedDefaultSurvey(prisma: PrismaClient) {
  const surveyCount = await prisma.survey.count();

  if (surveyCount > 0) {
    console.info("A survey already exists; leaving surveys untouched.");
    await publishMissingVersions(prisma);
    return;
  }

  const cardMapping = cardMappingSchema.parse(defaultCardMapping);
  assertDefinitionIsConsistent(cardMapping);

  await prisma.survey.create({
    data: {
      title: defaultSurveyTitle,
      ...defaultSurveyTexts,
      status: "PUBLISHED",
      cardMapping,
      fields: {
        create: defaultSurveyFields.map((field, fieldIndex) => ({
          key: field.key,
          type: field.type,
          label: field.label,
          helperText: field.helperText,
          placeholder: field.placeholder,
          required: field.required ?? false,
          allowOther: field.allowOther ?? false,
          allowNA: field.allowNA ?? false,
          validation: field.validation,
          sortOrder: fieldIndex,
          options: field.options
            ? {
                create: field.options.map((option, optionIndex) => ({
                  ...normalizeOption(option),
                  sortOrder: optionIndex,
                })),
              }
            : undefined,
        })),
      },
    },
  });

  console.info(
    `Default survey created with ${defaultSurveyFields.length} fields.`,
  );

  await publishMissingVersions(prisma);
}
