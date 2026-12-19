import { z } from "zod";

/**
 * Field keys identify answers in stored responses. They start with a lowercase
 * letter and use camelCase so they are safe object keys.
 */
export const fieldKeySchema = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*$/, "Use camelCase letters and numbers only")
  .max(64);

/** Validation rules an admin can attach to a field. */
export const fieldValidationSchema = z
  .object({
    minLength: z.number().int().min(0).optional(),
    maxLength: z.number().int().positive().optional(),
    wordLimit: z.number().int().positive().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    format: z.enum(["usZip"]).optional(),
  })
  .strict();

export type FieldValidation = z.infer<typeof fieldValidationSchema>;

/**
 * Tells the public home page which survey fields feed each part of a card.
 * Every answer not listed here still appears in the "Read more" view.
 */
export const cardMappingSchema = z
  .object({
    /** First non-empty answer is the card title. */
    title: z.array(fieldKeySchema).min(1),
    category: fieldKeySchema,
    address: z.array(fieldKeySchema).min(1),
    image: fieldKeySchema.optional(),
    description: z.array(fieldKeySchema).default([]),
    phone: fieldKeySchema.optional(),
    website: fieldKeySchema.optional(),
    hours: z
      .object({
        startDay: fieldKeySchema,
        endDay: fieldKeySchema,
        startTime: fieldKeySchema,
        endTime: fieldKeySchema,
      })
      .optional(),
    timeZone: fieldKeySchema.optional(),
    ageRange: fieldKeySchema.optional(),
    waitTime: fieldKeySchema.optional(),
  })
  .strict();

export type CardMapping = z.infer<typeof cardMappingSchema>;

export const surveyTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a title")
  .max(150, "Use 150 characters or fewer");

function optionalText(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `Use ${maxLength} characters or fewer`)
    .transform((value) => (value === "" ? null : value));
}

/** Survey-level texts an admin edits in the settings tab. */
export const surveySettingsSchema = z.object({
  title: surveyTitleSchema,
  introText: z.string().trim().max(2000, "Use 2000 characters or fewer"),
  deadlineText: optionalText(300),
  contactName: optionalText(100),
  contactEmail: z
    .string()
    .trim()
    .max(200, "Use 200 characters or fewer")
    .refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "Enter a valid email address",
    )
    .transform((value) => (value === "" ? null : value)),
  closingMessage: z.string().trim().max(2000, "Use 2000 characters or fewer"),
  termsText: z.string().trim().max(5000, "Use 5000 characters or fewer"),
});

export type SurveySettingsInput = z.input<typeof surveySettingsSchema>;
