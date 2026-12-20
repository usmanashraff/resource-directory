import { z } from "zod";

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `Keep ${label} under ${max} characters`)
    .transform((value) => (value === "" ? null : value));

const coordinate = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : Number(value)))
    .refine(
      (value) =>
        value === null ||
        (Number.isFinite(value) && value >= min && value <= max),
      `Enter ${label} between ${min} and ${max}`,
    );

export const resourceInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter a name")
      .max(200, "Keep the name under 200 characters"),
    address: z
      .string()
      .trim()
      .min(1, "Enter an address")
      .max(300, "Keep the address under 300 characters"),
    phone: optionalText(40, "the phone number"),
    website: optionalText(300, "the website").refine(
      (value) => value === null || /^https?:\/\/\S+$/i.test(value),
      "Enter a web address starting with http:// or https://",
    ),
    categoryIds: z
      .array(z.number().int().positive())
      .max(30, "Choose at most 30 categories"),
    newCategory: optionalText(100, "the category"),
    latitude: coordinate(-90, 90, "a latitude"),
    longitude: coordinate(-180, 180, "a longitude"),
    isActive: z.boolean(),
  })
  .refine((value) => (value.latitude === null) === (value.longitude === null), {
    message: "Enter both a latitude and a longitude, or leave both empty",
    path: ["latitude"],
  });

export type ResourceInput = z.input<typeof resourceInputSchema>;
export type ResourceValues = z.output<typeof resourceInputSchema>;
