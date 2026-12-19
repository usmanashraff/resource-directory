import { z } from "zod";
import { fieldTypeInfo, fieldTypeOrder } from "./survey-field-types";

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

const optionalLine = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `Use ${maxLength} characters or fewer`)
    .optional()
    .transform((value) => (value ? value : null));

const surveyFieldOptionInputSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Enter a label for every option")
    .max(120, "Use 120 characters or fewer"),
  /** Kept when editing so stored answers keep matching. */
  value: z.string().max(120).optional(),
});

export const surveyFieldTypeSchema = z.enum(fieldTypeOrder);

/**
 * Input for creating or editing a field. Settings that do not apply to the
 * chosen type are dropped, so the stored field is always consistent.
 */
export const surveyFieldInputSchema = z
  .object({
    type: surveyFieldTypeSchema,
    label: z
      .string()
      .trim()
      .min(1, "Enter a label")
      .max(200, "Use 200 characters or fewer"),
    helperText: optionalLine(300),
    placeholder: optionalLine(150),
    required: z.boolean(),
    allowOther: z.boolean(),
    allowNA: z.boolean(),
    validation: fieldValidationSchema.optional(),
    options: z.array(surveyFieldOptionInputSchema).max(200),
  })
  .superRefine((input, context) => {
    const info = fieldTypeInfo[input.type];
    const { validation } = input;

    if (info.hasOptions) {
      if (input.options.length === 0) {
        context.addIssue({
          code: "custom",
          path: ["options"],
          message: "Add at least one option",
        });
      }

      const labels = input.options.map((option) => option.label.toLowerCase());

      if (new Set(labels).size !== labels.length) {
        context.addIssue({
          code: "custom",
          path: ["options"],
          message: "Each option needs a different label",
        });
      }
    }

    if (
      validation?.minLength !== undefined &&
      validation.maxLength !== undefined &&
      validation.minLength > validation.maxLength
    ) {
      context.addIssue({
        code: "custom",
        path: ["validation", "minLength"],
        message: "Minimum length cannot be above the maximum",
      });
    }

    if (
      validation?.min !== undefined &&
      validation.max !== undefined &&
      validation.min > validation.max
    ) {
      context.addIssue({
        code: "custom",
        path: ["validation", "min"],
        message: "Minimum cannot be above the maximum",
      });
    }
  })
  .transform((input) => {
    const info = fieldTypeInfo[input.type];
    const validation: FieldValidation = {};

    for (const rule of info.rules) {
      const value = input.validation?.[rule];

      if (value !== undefined) Object.assign(validation, { [rule]: value });
    }

    return {
      type: input.type,
      label: input.label,
      helperText: input.helperText,
      placeholder: info.supportsPlaceholder ? input.placeholder : null,
      required: info.supportsRequired ? input.required : false,
      allowOther: info.supportsOther ? input.allowOther : false,
      allowNA: info.supportsNA ? input.allowNA : false,
      validation: Object.keys(validation).length > 0 ? validation : null,
      options: info.hasOptions ? input.options : [],
    };
  });

export type SurveyFieldInput = z.input<typeof surveyFieldInputSchema>;
