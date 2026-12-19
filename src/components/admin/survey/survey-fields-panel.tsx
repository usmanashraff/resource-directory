"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteFieldAction,
  moveFieldAction,
} from "@/features/survey/survey-actions";
import { fieldTypeInfo } from "@/features/survey/survey-field-types";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FieldFormSheet, type EditableField } from "./field-form-sheet";

type SurveyFieldsPanelProps = {
  surveyId: number;
  fields: EditableField[];
};

export function SurveyFieldsPanel({
  surveyId,
  fields,
}: SurveyFieldsPanelProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [fieldToDelete, setFieldToDelete] = useState<EditableField | null>(
    null,
  );
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function openSheet(field: EditableField | null) {
    setEditingField(field);
    setIsSheetOpen(true);
  }

  function handleMove(field: EditableField, direction: "up" | "down") {
    startTransition(async () => {
      const result = await moveFieldAction(field.id, direction);

      if (!result.ok) toast.error(result.error);
    });
  }

  function handleDelete() {
    const field = fieldToDelete;

    if (!field) return;

    startTransition(async () => {
      const result = await deleteFieldAction(field.id);

      if (result.ok) {
        toast.success("Field deleted");
        setIsDeleteOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  const questionCount = fields.filter(
    (field) => field.type !== "SECTION_HEADING",
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {questionCount} {questionCount === 1 ? "question" : "questions"}
        </p>
        <Button type="button" onClick={() => openSheet(null)}>
          <Plus aria-hidden="true" />
          Add field
        </Button>
      </div>

      {fields.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">No fields yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a field to start building the form.
          </p>
        </div>
      ) : (
        <ol className="space-y-2">
          {fields.map((field, index) => {
            const info = fieldTypeInfo[field.type];
            const isHeading = field.type === "SECTION_HEADING";

            return (
              <li
                key={field.id}
                className={cn(
                  "flex flex-wrap items-center gap-3 rounded-xl border p-3",
                  isHeading && "bg-muted/60",
                )}
              >
                <div className="min-w-0 flex-1 basis-56 space-y-1">
                  <p
                    className={cn(
                      "break-words",
                      isHeading ? "text-base font-semibold" : "font-medium",
                    )}
                  >
                    {field.label}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{info.label}</Badge>
                    {field.required ? <Badge>Required</Badge> : null}
                    {info.hasOptions ? (
                      <span>{field.options.length} options</span>
                    ) : null}
                    <span className="font-mono">{field.key}</span>
                  </div>
                </div>

                <div className="flex items-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleMove(field, "up")}
                    disabled={isPending || index === 0}
                    aria-label={`Move "${field.label}" up`}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleMove(field, "down")}
                    disabled={isPending || index === fields.length - 1}
                    aria-label={`Move "${field.label}" down`}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => openSheet(field)}
                    aria-label={`Edit "${field.label}"`}
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setFieldToDelete(field);
                      setIsDeleteOpen(true);
                    }}
                    aria-label={`Delete "${field.label}"`}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <FieldFormSheet
        surveyId={surveyId}
        field={editingField}
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this field?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{fieldToDelete?.label}&rdquo; will be removed from the
              form. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending ? "Deleting..." : "Delete field"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
