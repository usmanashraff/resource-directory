"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import type {
  AnswerValue,
  AnswerValues,
  SurveyRenderField,
} from "@/features/survey/survey-answers";
import { submitSurveyAction } from "@/features/survey/survey-response-actions";
import { checkImageFile } from "@/features/survey/image-rules";
import { honeypotName } from "@/features/survey/survey-spam";
import {
  toSubmittedValues,
  validateSubmission,
} from "@/features/survey/survey-validation";
import { Button } from "@/components/ui/button";
import { SurveyFormFields } from "./survey-form-fields";
import { SurveyHeader } from "./survey-header";

type PublicSurveyFormProps = {
  survey: {
    id: number;
    versionId: number;
    title: string;
    introText: string;
    deadlineText: string | null;
    contactName: string | null;
    contactEmail: string | null;
    closingMessage: string;
    termsText: string;
  };
  fields: SurveyRenderField[];
};

const defaultThanks =
  "Your response has been received. It will be reviewed before it appears in the directory.";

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
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const thanksRef = useRef<HTMLHeadingElement>(null);
  const errorCount = Object.keys(errors).length;

  useEffect(() => {
    // Move to the thank-you message so screen readers announce it.
    if (submitted) thanksRef.current?.focus();
  }, [submitted]);

  function handleChange(key: string, value: AnswerValue) {
    setValues((current) => ({ ...current, [key]: value }));
    // The message goes away as soon as the respondent corrects the field. The
    // text typed for "Other" belongs to the field it extends.
    const fieldKey = key.replace(/__other$/, "");

    setErrors((current) => {
      if (!(fieldKey in current)) return current;

      const next = { ...current };

      delete next[fieldKey];

      return next;
    });
  }

  function showErrors(found: Record<string, string>) {
    setErrors(found);

    const firstInvalid = fields.find((field) => field.key in found);

    if (firstInvalid) focusField(firstInvalid.key);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const result = validateSubmission(fields, toSubmittedValues(values));
    const imageField = fields.find((field) => field.type === "IMAGE_UPLOAD");
    const chosen = imageField ? values[imageField.key] : null;
    const file = chosen instanceof File ? chosen : null;
    const fileError = file ? checkImageFile(file) : null;

    if (!result.ok || (imageField && fileError)) {
      const found = result.ok ? {} : { ...result.errors };

      if (imageField && fileError) found[imageField.key] = fileError;

      showErrors(found);

      return;
    }

    setErrors({});

    const data = new FormData();
    const trap = event.currentTarget.elements.namedItem(honeypotName);

    data.set("surveyId", String(survey.id));
    data.set("versionId", String(survey.versionId));
    data.set("answers", JSON.stringify(result.answers));
    if (file) data.set("image", file);
    data.set(honeypotName, trap instanceof HTMLInputElement ? trap.value : "");

    startTransition(async () => {
      const response = await submitSurveyAction(data);

      if (response.ok) {
        setSubmitted(true);

        return;
      }

      if (response.fieldErrors) showErrors(response.fieldErrors);

      setSubmitError(response.error);
    });
  }

  if (submitted) {
    return (
      <div role="status" className="space-y-3 py-8 text-center">
        <h1
          ref={thanksRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none"
        >
          Thank you
        </h1>
        <p className="whitespace-pre-line">
          {survey.closingMessage || defaultThanks}
        </p>
      </div>
    );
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

      {/* Hidden from people. Only automated senders fill it in. */}
      <div aria-hidden="true" className="sr-only">
        <label>
          Leave this field blank
          <input
            name={honeypotName}
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </label>
      </div>

      {errorCount > 0 ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errorCount === 1
            ? "1 question needs your attention."
            : `${errorCount} questions need your attention.`}
        </p>
      ) : null}

      {submitError && errorCount === 0 ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {submitError}
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        disabled={isPending}
        className="w-full sm:w-auto"
      >
        {isPending ? "Submitting…" : "Submit"}
      </Button>
    </form>
  );
}
