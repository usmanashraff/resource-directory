"use client";

import type {
  AnswerValue,
  AnswerValues,
  SurveyRenderField,
} from "@/features/survey/survey-answers";
import { SurveyFieldInput } from "./survey-field-input";

type SurveyFormFieldsProps = {
  fields: SurveyRenderField[];
  values: AnswerValues;
  onChange: (key: string, value: AnswerValue) => void;
  errors?: Record<string, string>;
  termsText?: string;
};

/** The questions of a survey, shared by the admin preview and the public form. */
export function SurveyFormFields({
  fields,
  values,
  onChange,
  errors,
  termsText,
}: SurveyFormFieldsProps) {
  return (
    <div className="space-y-6">
      {fields.map((field) => (
        <SurveyFieldInput
          key={field.key}
          field={field}
          values={values}
          onChange={onChange}
          error={errors?.[field.key]}
          termsText={termsText}
        />
      ))}
    </div>
  );
}
