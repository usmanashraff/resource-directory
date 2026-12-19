"use client";

import { useState, type FormEvent } from "react";
import type {
  AnswerValue,
  AnswerValues,
  SurveyRenderField,
} from "@/features/survey/survey-answers";
import {
  toSubmittedValues,
  validateSubmission,
} from "@/features/survey/survey-validation";
import { Button } from "@/components/ui/button";
import { SurveyFormFields } from "./survey-form-fields";
import { SurveyHeader } from "./survey-header";

type PublicSurveyFormProps = {
  survey: {
    title: string;
    introText: string;
    deadlineText: string | null;
    contactName: string | null;
    contactEmail: string | null;
    termsText: string;
  };
  fields: SurveyRenderField[];
};

/** Moves focus to the first control of a field, so the error is announced. */
function focusField(key: string) {
  const element = document.getElementById(`field-${key}`);

  if (!element) return;

  const target =
    element instanceof HTMLFieldSetElement
      ? (element.querySelector<HTMLElement>(
          'input, button, [role="radio"], [role="checkbox"]',
        ) ?? element)
      : element;

  target.focus();
}

/** The public form. Every question comes from the published definition. */
export function PublicSurveyForm({ survey, fields }: PublicSurveyFormProps) {
  const [values, setValues] = useState<AnswerValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const errorCount = Object.keys(errors).length;

  function handleChange(key: string, value: AnswerValue) {
    setValues((current) => ({ ...current, [key]: value }));
    // The message goes away as soon as the respondent corrects the field.
    setErrors((current) => {
      if (!(key in current)) return current;

      const next = { ...current };

      delete next[key];

      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = validateSubmission(fields, toSubmittedValues(values));

    if (!result.ok) {
      setErrors(result.errors);

      const firstInvalid = fields.find((field) => field.key in result.errors);

      if (firstInvalid) focusField(firstInvalid.key);

      return;
    }

    setErrors({});
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      <SurveyHeader
        title={survey.title}
        introText={survey.introText}
        deadlineText={survey.deadlineText}
        contactName={survey.contactName}
        contactEmail={survey.contactEmail}
      />

      <SurveyFormFields
        fields={fields}
        values={values}
        onChange={handleChange}
        errors={errors}
        termsText={survey.termsText}
      />

      {errorCount > 0 ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errorCount === 1
            ? "1 question needs your attention."
            : `${errorCount} questions need your attention.`}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full sm:w-auto">
        Submit
      </Button>
    </form>
  );
}
