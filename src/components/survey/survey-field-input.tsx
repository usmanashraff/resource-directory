"use client";

import type { ReactNode } from "react";
import {
  naValue,
  otherValue,
  countWords,
  daysOfWeek,
  getOtherKey,
  readValidation,
  type AnswerValue,
  type AnswerValues,
  type SurveyRenderField,
} from "@/features/survey/survey-answers";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type SurveyFieldInputProps = {
  field: SurveyRenderField;
  values: AnswerValues;
  onChange: (key: string, value: AnswerValue) => void;
  error?: string;
  /** Text shown above the checkbox of a terms acknowledgement field. */
  termsText?: string;
};

type Choice = { label: string; value: string };

const textInputTypes = {
  SHORT_TEXT: "text",
  NUMBER: "number",
  EMAIL: "email",
  PHONE: "tel",
  URL: "url",
  TIME: "time",
} as const;

function RequiredMark({ required }: { required: boolean }) {
  return required ? (
    <>
      <span aria-hidden="true" className="text-destructive">
        {" "}
        *
      </span>
      <span className="sr-only"> (required)</span>
    </>
  ) : null;
}

function getChoices(field: SurveyRenderField): Choice[] {
  const base: Choice[] =
    field.type === "DAY_OF_WEEK" ? daysOfWeek : [...field.options];

  if (field.allowOther) {
    base.push({ label: "Other (please specify)", value: otherValue });
  }

  if (field.allowNA) base.push({ label: "N/A", value: naValue });

  return base;
}

export function SurveyFieldInput({
  field,
  values,
  onChange,
  error,
  termsText,
}: SurveyFieldInputProps) {
  const id = `field-${field.key}`;
  const helperId = field.helperText ? `${id}-helper` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy =
    [helperId, errorId].filter(Boolean).join(" ") || undefined;
  const validation = readValidation(field.validation);
  const value = values[field.key];
  const text = typeof value === "string" && value !== naValue ? value : "";
  const isNA = value === naValue;
  const otherAnswer = values[getOtherKey(field.key)];
  const otherText = typeof otherAnswer === "string" ? otherAnswer : "";

  const shell = (control: ReactNode, asGroup = false) => {
    const label = (
      <>
        {field.label}
        <RequiredMark required={field.required} />
      </>
    );
    const footer = (
      <>
        {field.helperText ? (
          <p id={helperId} className="text-sm text-muted-foreground">
            {field.helperText}
          </p>
        ) : null}
        {error ? (
          <p id={errorId} role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </>
    );

    return asGroup ? (
      <fieldset id={id} className="space-y-2" aria-describedby={describedBy}>
        <legend className="mb-1 text-sm font-medium">{label}</legend>
        {control}
        {footer}
      </fieldset>
    ) : (
      <div className="space-y-2">
        <Label htmlFor={id}>{label}</Label>
        {control}
        {footer}
      </div>
    );
  };

  const otherInput = (
    <Input
      value={otherText}
      onChange={(event) => onChange(getOtherKey(field.key), event.target.value)}
      placeholder="Please specify"
      aria-label={`${field.label}: other`}
      maxLength={200}
    />
  );

  const naToggle = field.allowNA ? (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <Checkbox
        checked={isNA}
        onCheckedChange={(checked) =>
          onChange(field.key, checked ? naValue : "")
        }
      />
      <span>N/A</span>
    </label>
  ) : null;

  const commonInputProps = {
    id,
    disabled: isNA,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  };

  switch (field.type) {
    case "SECTION_HEADING":
      return (
        <div className="space-y-1 border-t pt-6">
          <h2 className="text-xl font-semibold">{field.label}</h2>
          {field.helperText ? (
            <p className="text-sm text-muted-foreground">{field.helperText}</p>
          ) : null}
        </div>
      );

    case "SHORT_TEXT":
    case "NUMBER":
    case "EMAIL":
    case "PHONE":
    case "URL":
    case "TIME":
      return shell(
        <>
          <Input
            {...commonInputProps}
            type={textInputTypes[field.type]}
            value={text}
            placeholder={field.placeholder ?? undefined}
            maxLength={
              field.type === "SHORT_TEXT" ? validation.maxLength : undefined
            }
            min={field.type === "NUMBER" ? validation.min : undefined}
            max={field.type === "NUMBER" ? validation.max : undefined}
            onChange={(event) => onChange(field.key, event.target.value)}
          />
          {naToggle}
        </>,
      );

    case "LONG_TEXT": {
      const words = countWords(text);

      return shell(
        <>
          <Textarea
            {...commonInputProps}
            rows={5}
            value={text}
            placeholder={field.placeholder ?? undefined}
            maxLength={validation.maxLength}
            onChange={(event) => onChange(field.key, event.target.value)}
          />
          {validation.wordLimit ? (
            <p
              className={
                words > validation.wordLimit
                  ? "text-sm text-destructive"
                  : "text-sm text-muted-foreground"
              }
            >
              {words} / {validation.wordLimit} words
            </p>
          ) : null}
          {naToggle}
        </>,
      );
    }

    case "SINGLE_SELECT":
    case "DAY_OF_WEEK": {
      const choices = getChoices(field);

      return shell(
        <>
          <Select
            value={typeof value === "string" && value ? value : null}
            items={choices}
            onValueChange={(next) => onChange(field.key, next ?? "")}
          >
            <SelectTrigger
              id={id}
              className="h-11 w-full"
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
            >
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {choices.map((choice) => (
                <SelectItem key={choice.value} value={choice.value}>
                  {choice.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {value === otherValue ? otherInput : null}
        </>,
      );
    }

    case "RADIO": {
      const choices = getChoices(field);

      return shell(
        <>
          <RadioGroup
            value={typeof value === "string" ? value : ""}
            onValueChange={(next) => onChange(field.key, String(next))}
            aria-label={field.label}
          >
            {choices.map((choice) => (
              <label
                key={choice.value}
                className="flex min-h-11 cursor-pointer items-center gap-3"
              >
                <RadioGroupItem value={choice.value} />
                <span className="break-words">{choice.label}</span>
              </label>
            ))}
          </RadioGroup>
          {value === otherValue ? otherInput : null}
        </>,
        true,
      );
    }

    case "MULTI_SELECT": {
      const choices = getChoices(field);
      const selected = Array.isArray(value) ? value : [];

      function toggle(choiceValue: string, checked: boolean) {
        if (!checked) {
          onChange(
            field.key,
            selected.filter((item) => item !== choiceValue),
          );
        } else if (choiceValue === naValue) {
          onChange(field.key, [naValue]);
        } else {
          onChange(field.key, [
            ...selected.filter((item) => item !== naValue),
            choiceValue,
          ]);
        }
      }

      return shell(
        <>
          {choices.map((choice) => (
            <label
              key={choice.value}
              className="flex min-h-11 cursor-pointer items-center gap-3"
            >
              <Checkbox
                checked={selected.includes(choice.value)}
                onCheckedChange={(checked) => toggle(choice.value, checked)}
              />
              <span className="break-words">{choice.label}</span>
            </label>
          ))}
          {selected.includes(otherValue) ? otherInput : null}
        </>,
        true,
      );
    }

    case "IMAGE_UPLOAD":
      return shell(
        <Input
          {...commonInputProps}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          onChange={(event) =>
            onChange(field.key, event.target.files?.[0] ?? null)
          }
        />,
      );

    case "TERMS_ACKNOWLEDGEMENT":
      return shell(
        <>
          {termsText ? (
            <div
              // Focusable, so a keyboard user can scroll long terms.
              tabIndex={0}
              role="region"
              aria-label="Terms and conditions"
              className="max-h-48 overflow-y-auto rounded-lg border bg-muted/40 p-3 text-sm whitespace-pre-line focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {termsText}
            </div>
          ) : null}
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <Checkbox
              checked={value === true}
              onCheckedChange={(checked) => onChange(field.key, checked)}
              aria-invalid={error ? true : undefined}
            />
            <span>{field.placeholder || "I Agree"}</span>
          </label>
        </>,
        true,
      );
  }
}
