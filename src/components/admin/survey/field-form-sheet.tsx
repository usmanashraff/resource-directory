"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import type { SurveyFieldType } from "@/generated/prisma/enums";
import {
  createFieldAction,
  updateFieldAction,
} from "@/features/survey/survey-actions";
import {
  fieldTypeInfo,
  fieldTypeOrder,
  type ValidationRule,
} from "@/features/survey/survey-field-types";
import { fieldValidationSchema } from "@/features/survey/survey-schemas";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FieldOptionsEditor, type OptionDraft } from "./field-options-editor";

export type EditableField = {
  id: number;
  key: string;
  type: SurveyFieldType;
  label: string;
  helperText: string | null;
  placeholder: string | null;
  required: boolean;
  allowOther: boolean;
  allowNA: boolean;
  validation: unknown;
  options: { label: string; value: string }[];
};

type FormValues = {
  type: SurveyFieldType;
  label: string;
  helperText: string;
  placeholder: string;
  required: boolean;
  allowOther: boolean;
  allowNA: boolean;
  options: OptionDraft[];
  minLength: string;
  maxLength: string;
  wordLimit: string;
  min: string;
  max: string;
  format: "" | "usZip";
};

const typeItems = fieldTypeOrder.map((type) => ({
  value: type,
  label: fieldTypeInfo[type].label,
}));

const numberRules: { rule: ValidationRule; label: string }[] = [
  { rule: "minLength", label: "Minimum length (characters)" },
  { rule: "maxLength", label: "Maximum length (characters)" },
  { rule: "wordLimit", label: "Word limit" },
  { rule: "min", label: "Minimum value" },
  { rule: "max", label: "Maximum value" },
];

function toFormValues(field: EditableField | null): FormValues {
  const validation = fieldValidationSchema.safeParse(field?.validation ?? {});
  const rules = validation.success ? validation.data : {};

  return {
    type: field?.type ?? "SHORT_TEXT",
    label: field?.label ?? "",
    helperText: field?.helperText ?? "",
    placeholder: field?.placeholder ?? "",
    required: field?.required ?? false,
    allowOther: field?.allowOther ?? false,
    allowNA: field?.allowNA ?? false,
    options: field?.options.map(({ label, value }) => ({ label, value })) ?? [],
    minLength: rules.minLength?.toString() ?? "",
    maxLength: rules.maxLength?.toString() ?? "",
    wordLimit: rules.wordLimit?.toString() ?? "",
    min: rules.min?.toString() ?? "",
    max: rules.max?.toString() ?? "",
    format: rules.format ?? "",
  };
}

function toNumber(value: string) {
  return value.trim() === "" ? undefined : Number(value);
}

function toActionInput(values: FormValues) {
  return {
    type: values.type,
    label: values.label,
    helperText: values.helperText,
    placeholder: values.placeholder,
    required: values.required,
    allowOther: values.allowOther,
    allowNA: values.allowNA,
    options: values.options,
    validation: {
      minLength: toNumber(values.minLength),
      maxLength: toNumber(values.maxLength),
      wordLimit: toNumber(values.wordLimit),
      min: toNumber(values.min),
      max: toNumber(values.max),
      format: values.format || undefined,
    },
  };
}

function Row({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <Checkbox checked={checked} onCheckedChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

type FieldFormSheetProps = {
  surveyId: number;
  /** The field being edited, or null to add a new one. */
  field: EditableField | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function FieldFormSheet({
  surveyId,
  field,
  open,
  onOpenChange,
}: FieldFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        {/* Remount per field so the form always starts from its values. */}
        <FieldForm
          key={field?.id ?? "new"}
          surveyId={surveyId}
          field={field}
          onDone={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  );
}

function FieldForm({
  surveyId,
  field,
  onDone,
}: {
  surveyId: number;
  field: EditableField | null;
  onDone: () => void;
}) {
  const [values, setValues] = useState(() => toFormValues(field));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const info = fieldTypeInfo[values.type];

  function set<K extends keyof FormValues>(name: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const input = toActionInput(values);
      const result = field
        ? await updateFieldAction(field.id, input)
        : await createFieldAction(surveyId, input);

      if (result.ok) {
        toast.success(field ? "Field saved" : "Field added");
        onDone();
        return;
      }

      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
    });
  }

  const optionsError =
    errors.options ??
    Object.entries(errors).find(([key]) => key.startsWith("options."))?.[1];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <SheetHeader>
        <SheetTitle>{field ? "Edit field" : "Add field"}</SheetTitle>
        <SheetDescription>{info.description}</SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-4">
        <Row id="field-type" label="Type" error={errors.type}>
          <Select
            value={values.type}
            items={typeItems}
            disabled={field !== null}
            onValueChange={(value) => {
              if (value) set("type", value as SurveyFieldType);
            }}
          >
            <SelectTrigger id="field-type" className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {typeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>

        <Row
          id="field-label"
          label={values.type === "SECTION_HEADING" ? "Heading" : "Label"}
          error={errors.label}
        >
          <Input
            id="field-label"
            value={values.label}
            maxLength={200}
            onChange={(event) => set("label", event.target.value)}
            aria-invalid={errors.label ? true : undefined}
          />
        </Row>

        <Row
          id="field-helper"
          label="Helper text"
          error={errors.helperText}
          hint="Optional hint shown under the field."
        >
          <Input
            id="field-helper"
            value={values.helperText}
            maxLength={300}
            onChange={(event) => set("helperText", event.target.value)}
          />
        </Row>

        {info.supportsPlaceholder ? (
          <Row
            id="field-placeholder"
            label={
              values.type === "TERMS_ACKNOWLEDGEMENT"
                ? "Checkbox caption"
                : "Placeholder"
            }
            error={errors.placeholder}
          >
            <Input
              id="field-placeholder"
              value={values.placeholder}
              maxLength={150}
              onChange={(event) => set("placeholder", event.target.value)}
            />
          </Row>
        ) : null}

        {info.hasOptions ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">Options</p>
            <FieldOptionsEditor
              options={values.options}
              onChange={(options) => set("options", options)}
              error={optionsError}
            />
          </div>
        ) : null}

        {info.rules.length > 0 ? (
          <fieldset className="space-y-4 rounded-xl border p-4">
            <legend className="px-1 text-sm font-medium">Validation</legend>
            {numberRules
              .filter(({ rule }) => info.rules.includes(rule))
              .map(({ rule, label }) => (
                <Row
                  key={rule}
                  id={`field-${rule}`}
                  label={label}
                  error={errors[`validation.${rule}`]}
                >
                  <Input
                    id={`field-${rule}`}
                    type="number"
                    inputMode="numeric"
                    value={values[rule as "min"]}
                    onChange={(event) => set(rule as "min", event.target.value)}
                  />
                </Row>
              ))}
            {info.rules.includes("format") ? (
              <Toggle
                label="Must be a US ZIP code (12345 or 12345-6789)"
                checked={values.format === "usZip"}
                onChange={(checked) => set("format", checked ? "usZip" : "")}
              />
            ) : null}
          </fieldset>
        ) : null}

        <div>
          {info.supportsRequired ? (
            <Toggle
              label="Required"
              checked={values.required}
              onChange={(checked) => set("required", checked)}
            />
          ) : null}
          {info.supportsOther ? (
            <Toggle
              label={'Add an "Other (please specify)" choice'}
              checked={values.allowOther}
              onChange={(checked) => set("allowOther", checked)}
            />
          ) : null}
          {info.supportsNA ? (
            <Toggle
              label={'Add an "N/A" choice'}
              checked={values.allowNA}
              onChange={(checked) => set("allowNA", checked)}
            />
          ) : null}
        </div>
      </div>

      <SheetFooter className="border-t">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : field ? "Save field" : "Add field"}
        </Button>
      </SheetFooter>
    </form>
  );
}
