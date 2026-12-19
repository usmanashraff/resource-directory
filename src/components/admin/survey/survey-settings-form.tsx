"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { updateSurveySettingsAction } from "@/features/survey/survey-actions";
import type { SurveySettingsInput } from "@/features/survey/survey-schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type SurveySettingsFormProps = {
  surveyId: number;
  initialValues: Required<SurveySettingsInput>;
};

type TextFieldProps = {
  name: keyof SurveySettingsInput;
  label: string;
  hint?: string;
  rows?: number;
  type?: "text" | "email";
  maxLength: number;
  value: string;
  error?: string;
  onChange: (name: keyof SurveySettingsInput, value: string) => void;
};

function TextField({
  name,
  label,
  hint,
  rows,
  type = "text",
  maxLength,
  value,
  error,
  onChange,
}: TextFieldProps) {
  const id = `survey-${name}`;
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");
  const sharedProps = {
    id,
    value,
    maxLength,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {rows ? (
        <Textarea
          {...sharedProps}
          rows={rows}
          onChange={(event) => onChange(name, event.target.value)}
        />
      ) : (
        <Input
          {...sharedProps}
          type={type}
          onChange={(event) => onChange(name, event.target.value)}
        />
      )}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SurveySettingsForm({
  surveyId,
  initialValues,
}: SurveySettingsFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function handleChange(name: keyof SurveySettingsInput, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await updateSurveySettingsAction(surveyId, values);

      if (result.ok) {
        setErrors({});
        toast.success("Settings saved");
        return;
      }

      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
    });
  }

  const field = (name: keyof SurveySettingsInput) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: handleChange,
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-6">
      <TextField
        {...field("title")}
        label="Title"
        maxLength={150}
        hint="Shown at the top of the public form."
      />
      <TextField
        {...field("introText")}
        label="Introduction"
        rows={4}
        maxLength={2000}
        hint="A short welcome shown above the questions."
      />
      <TextField
        {...field("deadlineText")}
        label="Deadline note"
        maxLength={300}
        hint="For example: Please submit your response by January 31."
      />

      <fieldset className="space-y-4 rounded-xl border p-4">
        <legend className="px-1 text-sm font-medium">Contact</legend>
        <TextField
          {...field("contactName")}
          label="Contact name"
          maxLength={100}
        />
        <TextField
          {...field("contactEmail")}
          label="Contact email"
          type="email"
          maxLength={200}
          hint="Respondents can write here with questions."
        />
      </fieldset>

      <TextField
        {...field("closingMessage")}
        label="Closing message"
        rows={3}
        maxLength={2000}
        hint="Shown after a response is submitted."
      />
      <TextField
        {...field("termsText")}
        label="Terms and conditions"
        rows={6}
        maxLength={5000}
        hint="Shown before the acknowledgement checkbox."
      />

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
