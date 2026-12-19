"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import type { SurveyFieldType } from "@/generated/prisma/enums";
import { updateCardMappingAction } from "@/features/survey/survey-actions";
import {
  cardSlots,
  type CardSlot,
  type CardSlotId,
  type CardSlotValues,
} from "@/features/survey/card-mapping";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type MappableField = {
  key: string;
  label: string;
  type: SurveyFieldType;
};

type SurveyCardMappingFormProps = {
  surveyId: number;
  fields: MappableField[];
  initialValues: CardSlotValues;
};

const noneValue = "__none__";

function SlotError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={id} role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}

type SlotInputProps = {
  slot: CardSlot;
  candidates: MappableField[];
  value: string[];
  error?: string;
  onChange: (value: string[]) => void;
};

function SingleSlot({
  slot,
  candidates,
  value,
  error,
  onChange,
}: SlotInputProps) {
  const items = [
    { value: noneValue, label: "None" },
    ...candidates.map((field) => ({ value: field.key, label: field.label })),
  ];
  const triggerId = `card-${slot.id}`;

  return (
    <div className="space-y-2">
      <Label htmlFor={triggerId}>{slot.label}</Label>
      <Select
        value={value[0] ?? noneValue}
        items={items}
        onValueChange={(next) =>
          onChange(next && next !== noneValue ? [next] : [])
        }
      >
        <SelectTrigger
          id={triggerId}
          className="h-11 w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${triggerId}-error` : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {slot.hint ? (
        <p className="text-sm text-muted-foreground">{slot.hint}</p>
      ) : null}
      <SlotError id={`${triggerId}-error`} error={error} />
    </div>
  );
}

function MultiSlot({
  slot,
  candidates,
  value,
  error,
  onChange,
}: SlotInputProps) {
  const groupId = `card-${slot.id}`;

  function toggle(key: string, checked: boolean) {
    const next = checked
      ? [...value, key]
      : value.filter((item) => item !== key);

    // Keep survey order so the card always reads the same way.
    onChange(
      candidates.map((field) => field.key).filter((k) => next.includes(k)),
    );
  }

  return (
    <fieldset
      className="space-y-1"
      aria-describedby={error ? `${groupId}-error` : undefined}
    >
      <legend className="mb-1 text-sm font-medium">{slot.label}</legend>
      {candidates.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          The survey has no suitable fields yet.
        </p>
      ) : (
        candidates.map((field) => (
          <label
            key={field.key}
            className="flex min-h-11 cursor-pointer items-center gap-3"
          >
            <Checkbox
              checked={value.includes(field.key)}
              onCheckedChange={(checked) => toggle(field.key, checked)}
            />
            <span className="break-words">{field.label}</span>
          </label>
        ))
      )}
      {slot.hint ? (
        <p className="text-sm text-muted-foreground">{slot.hint}</p>
      ) : null}
      <SlotError id={`${groupId}-error`} error={error} />
    </fieldset>
  );
}

const groups: { title: string; description?: string; ids: CardSlotId[] }[] = [
  {
    title: "Main details",
    description: "Required to publish the survey.",
    ids: ["title", "category", "address"],
  },
  {
    title: "Extra details",
    ids: ["image", "description", "phone", "website"],
  },
  {
    title: "Opening hours",
    description: "Choose all four parts, or leave all of them empty.",
    ids: ["hoursStartDay", "hoursEndDay", "hoursStartTime", "hoursEndTime"],
  },
  {
    title: "More",
    ids: ["timeZone", "ageRange", "waitTime"],
  },
];

export function SurveyCardMappingForm({
  surveyId,
  fields,
  initialValues,
}: SurveyCardMappingFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await updateCardMappingAction(surveyId, values);

      if (result.ok) {
        setErrors({});
        toast.success("Card mapping saved");
        return;
      }

      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-8">
      <p className="text-sm text-muted-foreground">
        Choose which answers appear on each resource card on the home page.
        Every other answer is still shown when someone opens the full details.
      </p>

      {groups.map((group) => (
        <section key={group.title} className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">{group.title}</h2>
            {group.description ? (
              <p className="text-sm text-muted-foreground">
                {group.description}
              </p>
            ) : null}
          </div>

          {group.ids.map((id) => {
            const slot = cardSlots.find((item) => item.id === id);

            if (!slot) return null;

            const candidates = fields.filter((field) =>
              slot.types.includes(field.type),
            );
            const props = {
              slot,
              candidates,
              value: values[id],
              error: errors[id],
              onChange: (value: string[]) =>
                setValues((current) => ({ ...current, [id]: value })),
            };

            return slot.kind === "multi" ? (
              <MultiSlot key={id} {...props} />
            ) : (
              <SingleSlot key={id} {...props} />
            );
          })}
        </section>
      ))}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save card mapping"}
      </Button>
    </form>
  );
}
