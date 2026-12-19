"use client";

import { useState } from "react";
import type {
  AnswerValue,
  AnswerValues,
  SurveyRenderField,
} from "@/features/survey/survey-answers";
import { SurveyFormFields } from "@/components/survey/survey-form-fields";
import { Button } from "@/components/ui/button";

type SurveyPreviewProps = {
  survey: {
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

/** Shows the form as respondents will see it. Nothing here is submitted. */
export function SurveyPreview({ survey, fields }: SurveyPreviewProps) {
  const [values, setValues] = useState<AnswerValues>({});

  function handleChange(key: string, value: AnswerValue) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  const contact = [survey.contactName, survey.contactEmail]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        This is how the form looks to respondents. Answers typed here are not
        saved.
      </p>

      <div className="max-w-2xl space-y-6 rounded-xl border p-4 sm:p-6">
        <header className="space-y-3">
          <h2 className="text-2xl font-semibold break-words">{survey.title}</h2>
          {survey.introText ? (
            <p className="whitespace-pre-line">{survey.introText}</p>
          ) : null}
          {survey.deadlineText ? (
            <p className="text-sm font-medium">{survey.deadlineText}</p>
          ) : null}
          {contact ? (
            <p className="text-sm text-muted-foreground">
              Questions? Contact {contact}
            </p>
          ) : null}
        </header>

        {fields.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Add fields in the Fields tab to see them here.
          </p>
        ) : (
          <SurveyFormFields
            fields={fields}
            values={values}
            onChange={handleChange}
            termsText={survey.termsText}
          />
        )}

        <Button type="button" disabled>
          Submit (preview only)
        </Button>

        {survey.closingMessage ? (
          <div className="rounded-lg bg-muted/60 p-3 text-sm">
            <p className="font-medium">Shown after a response is submitted</p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">
              {survey.closingMessage}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
