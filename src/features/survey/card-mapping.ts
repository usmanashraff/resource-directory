import type { SurveyFieldType } from "@/generated/prisma/enums";
import { cardMappingSchema, type CardMapping } from "./survey-schemas";

export type CardSlotId =
  | "title"
  | "category"
  | "address"
  | "image"
  | "description"
  | "phone"
  | "website"
  | "hoursStartDay"
  | "hoursEndDay"
  | "hoursStartTime"
  | "hoursEndTime"
  | "timeZone"
  | "ageRange"
  | "waitTime";

export type CardSlot = {
  id: CardSlotId;
  label: string;
  hint?: string;
  /** "multi" slots take several fields, "single" slots take at most one. */
  kind: "single" | "multi";
  required: boolean;
  types: SurveyFieldType[];
};

const choiceTypes: SurveyFieldType[] = [
  "SINGLE_SELECT",
  "RADIO",
  "MULTI_SELECT",
];

/** The parts of a home page card an admin can connect to survey fields. */
export const cardSlots: CardSlot[] = [
  {
    id: "title",
    label: "Card title",
    hint: "The first field with an answer is used.",
    kind: "multi",
    required: true,
    types: ["SHORT_TEXT"],
  },
  {
    id: "category",
    label: "Category badge",
    kind: "single",
    required: true,
    types: choiceTypes,
  },
  {
    id: "address",
    label: "Address",
    hint: "Joined in survey order, for example street, city, state, ZIP.",
    kind: "multi",
    required: true,
    types: ["SHORT_TEXT", ...choiceTypes],
  },
  {
    id: "image",
    label: "Card image",
    kind: "single",
    required: false,
    types: ["IMAGE_UPLOAD"],
  },
  {
    id: "description",
    label: "Highlights",
    hint: "Shown under the title, in survey order.",
    kind: "multi",
    required: false,
    types: ["SHORT_TEXT", "LONG_TEXT", ...choiceTypes],
  },
  {
    id: "phone",
    label: "Phone",
    kind: "single",
    required: false,
    types: ["PHONE"],
  },
  {
    id: "website",
    label: "Website",
    kind: "single",
    required: false,
    types: ["URL"],
  },
  {
    id: "hoursStartDay",
    label: "Hours: first day",
    kind: "single",
    required: false,
    types: ["DAY_OF_WEEK"],
  },
  {
    id: "hoursEndDay",
    label: "Hours: last day",
    kind: "single",
    required: false,
    types: ["DAY_OF_WEEK"],
  },
  {
    id: "hoursStartTime",
    label: "Hours: opening time",
    kind: "single",
    required: false,
    types: ["TIME"],
  },
  {
    id: "hoursEndTime",
    label: "Hours: closing time",
    kind: "single",
    required: false,
    types: ["TIME"],
  },
  {
    id: "timeZone",
    label: "Time zone",
    hint: "Needed to show whether a place is open now.",
    kind: "single",
    required: false,
    types: choiceTypes,
  },
  {
    id: "ageRange",
    label: "Age range",
    kind: "single",
    required: false,
    types: choiceTypes,
  },
  {
    id: "waitTime",
    label: "Waiting time",
    kind: "single",
    required: false,
    types: ["SHORT_TEXT", ...choiceTypes],
  },
];

export type CardSlotValues = Record<CardSlotId, string[]>;

export function emptySlotValues(): CardSlotValues {
  return Object.fromEntries(
    cardSlots.map((slot) => [slot.id, []]),
  ) as unknown as CardSlotValues;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readKeys(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function readKey(value: unknown): string[] {
  return typeof value === "string" && value !== "" ? [value] : [];
}

/**
 * Reads a stored mapping for the editor. A draft survey can have an empty or
 * incomplete mapping, so anything missing or malformed is simply left out.
 */
export function mappingToSlotValues(stored: unknown): CardSlotValues {
  const mapping = asRecord(stored);
  const hours = asRecord(mapping.hours);
  const values = emptySlotValues();

  values.title = readKeys(mapping.title);
  values.category = readKey(mapping.category);
  values.address = readKeys(mapping.address);
  values.image = readKey(mapping.image);
  values.description = readKeys(mapping.description);
  values.phone = readKey(mapping.phone);
  values.website = readKey(mapping.website);
  values.hoursStartDay = readKey(hours.startDay);
  values.hoursEndDay = readKey(hours.endDay);
  values.hoursStartTime = readKey(hours.startTime);
  values.hoursEndTime = readKey(hours.endTime);
  values.timeZone = readKey(mapping.timeZone);
  values.ageRange = readKey(mapping.ageRange);
  values.waitTime = readKey(mapping.waitTime);

  return values;
}

/** Turns slot values into the stored shape. Does not check them. */
export function slotValuesToMapping(values: CardSlotValues) {
  const [startDay] = values.hoursStartDay;
  const [endDay] = values.hoursEndDay;
  const [startTime] = values.hoursStartTime;
  const [endTime] = values.hoursEndTime;
  const hasHours = Boolean(startDay || endDay || startTime || endTime);

  return {
    title: values.title,
    category: values.category[0],
    address: values.address,
    image: values.image[0],
    description: values.description,
    phone: values.phone[0],
    website: values.website[0],
    hours: hasHours ? { startDay, endDay, startTime, endTime } : undefined,
    timeZone: values.timeZone[0],
    ageRange: values.ageRange[0],
    waitTime: values.waitTime[0],
  };
}

/** Drops one field key from a stored mapping, for when a field is deleted. */
export function removeKeyFromMapping(stored: unknown, key: string) {
  const values = mappingToSlotValues(stored);

  for (const slot of cardSlots) {
    values[slot.id] = values[slot.id].filter((item) => item !== key);
  }

  return slotValuesToMapping(values);
}

type FieldRef = { key: string; type: SurveyFieldType };

export type BuildMappingResult =
  | { ok: true; mapping: CardMapping }
  | { ok: false; errors: Partial<Record<CardSlotId, string>> };

/** Checks slot values against the survey's fields and builds the mapping. */
export function buildCardMapping(
  values: CardSlotValues,
  fields: FieldRef[],
): BuildMappingResult {
  const errors: Partial<Record<CardSlotId, string>> = {};
  const typeByKey = new Map(fields.map((field) => [field.key, field.type]));

  for (const slot of cardSlots) {
    const keys = values[slot.id];

    if (slot.kind === "single" && keys.length > 1) {
      errors[slot.id] = "Choose one field";
    } else if (slot.required && keys.length === 0) {
      errors[slot.id] = "Choose at least one field";
    } else if (new Set(keys).size !== keys.length) {
      errors[slot.id] = "Each field can only be chosen once";
    } else if (
      keys.some((key) => {
        const type = typeByKey.get(key);

        return type === undefined || !slot.types.includes(type);
      })
    ) {
      errors[slot.id] = "Choose a field that suits this part of the card";
    }
  }

  const hoursIds: CardSlotId[] = [
    "hoursStartDay",
    "hoursEndDay",
    "hoursStartTime",
    "hoursEndTime",
  ];
  const chosenHours = hoursIds.filter((id) => values[id].length > 0);

  if (chosenHours.length > 0 && chosenHours.length < hoursIds.length) {
    for (const id of hoursIds) {
      if (values[id].length === 0 && !errors[id]) {
        errors[id] = "Choose all four hours fields, or none";
      }
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const parsed = cardMappingSchema.safeParse(slotValuesToMapping(values));

  if (!parsed.success) {
    return { ok: false, errors: { title: "The card mapping is not valid" } };
  }

  return { ok: true, mapping: parsed.data };
}
