"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type OptionDraft = { label: string; value?: string };

type FieldOptionsEditorProps = {
  options: OptionDraft[];
  onChange: (options: OptionDraft[]) => void;
  error?: string;
};

export function FieldOptionsEditor({
  options,
  onChange,
  error,
}: FieldOptionsEditorProps) {
  function updateLabel(index: number, label: string) {
    onChange(
      options.map((option, i) => (i === index ? { ...option, label } : option)),
    );
  }

  function move(index: number, offset: -1 | 1) {
    const target = index + offset;

    if (target < 0 || target >= options.length) return;

    const next = [...options];

    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {options.map((option, index) => (
          <li key={index} className="flex items-center gap-1">
            <Input
              value={option.label}
              onChange={(event) => updateLabel(index, event.target.value)}
              maxLength={120}
              aria-label={`Option ${index + 1}`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => move(index, -1)}
              disabled={index === 0}
              aria-label={`Move option ${index + 1} up`}
            >
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => move(index, 1)}
              disabled={index === options.length - 1}
              aria-label={`Move option ${index + 1} down`}
            >
              <ArrowDown aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onChange(options.filter((_, i) => i !== index))}
              aria-label={`Remove option ${index + 1}`}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>

      <Button
        type="button"
        variant="outline"
        onClick={() => onChange([...options, { label: "" }])}
      >
        <Plus aria-hidden="true" />
        Add option
      </Button>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
