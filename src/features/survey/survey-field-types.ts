import type { SurveyFieldType } from "@/generated/prisma/enums";

export type ValidationRule =
  "minLength" | "maxLength" | "wordLimit" | "min" | "max" | "format";

export type FieldTypeInfo = {
  label: string;
  description: string;
  hasOptions: boolean;
  supportsOther: boolean;
  supportsNA: boolean;
  supportsRequired: boolean;
  supportsPlaceholder: boolean;
  rules: ValidationRule[];
};

const none: FieldTypeInfo = {
  label: "",
  description: "",
  hasOptions: false,
  supportsOther: false,
  supportsNA: true,
  supportsRequired: true,
  supportsPlaceholder: false,
  rules: [],
};

/** What each field type can do. Used by the builder form and the server. */
export const fieldTypeInfo: Record<SurveyFieldType, FieldTypeInfo> = {
  SHORT_TEXT: {
    ...none,
    label: "Short text",
    description: "A single line of text",
    supportsPlaceholder: true,
    rules: ["minLength", "maxLength", "format"],
  },
  LONG_TEXT: {
    ...none,
    label: "Long text",
    description: "A paragraph with an optional word limit",
    supportsPlaceholder: true,
    rules: ["minLength", "maxLength", "wordLimit"],
  },
  NUMBER: {
    ...none,
    label: "Number",
    description: "A number with optional minimum and maximum",
    supportsPlaceholder: true,
    rules: ["min", "max"],
  },
  EMAIL: {
    ...none,
    label: "Email",
    description: "An email address",
    supportsPlaceholder: true,
  },
  PHONE: {
    ...none,
    label: "Phone",
    description: "A phone number",
    supportsPlaceholder: true,
  },
  URL: {
    ...none,
    label: "Website (URL)",
    description: "A web address",
    supportsPlaceholder: true,
  },
  SINGLE_SELECT: {
    ...none,
    label: "Dropdown",
    description: "Pick one option from a list",
    hasOptions: true,
    supportsOther: true,
  },
  RADIO: {
    ...none,
    label: "Radio buttons",
    description: "Pick one option, all shown at once",
    hasOptions: true,
    supportsOther: true,
  },
  MULTI_SELECT: {
    ...none,
    label: "Checkboxes",
    description: "Pick any number of options",
    hasOptions: true,
    supportsOther: true,
  },
  TIME: { ...none, label: "Time", description: "A time of day" },
  DAY_OF_WEEK: {
    ...none,
    label: "Day of week",
    description: "Monday to Sunday",
  },
  IMAGE_UPLOAD: {
    ...none,
    label: "Image upload",
    description: "One image file",
    supportsNA: false,
  },
  SECTION_HEADING: {
    ...none,
    label: "Section heading",
    description: "A title that groups the fields below it",
    supportsNA: false,
    supportsRequired: false,
  },
  TERMS_ACKNOWLEDGEMENT: {
    ...none,
    label: "Terms acknowledgement",
    description: "A checkbox to agree to the terms",
    supportsNA: false,
    supportsPlaceholder: true,
  },
};

export const fieldTypeOrder = Object.keys(fieldTypeInfo) as SurveyFieldType[];
