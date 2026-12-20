"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Copy, Inbox, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteSurveyAction,
  duplicateSurveyAction,
} from "@/features/survey/survey-actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type SurveyRowActionsProps = {
  surveyId: number;
  title: string;
};

export function SurveyRowActions({ surveyId, title }: SurveyRowActionsProps) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDuplicate() {
    startTransition(async () => {
      const result = await duplicateSurveyAction(surveyId);

      if (result.ok) {
        toast.success("Survey duplicated as a draft");
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteSurveyAction(surveyId);

      if (result.ok) {
        toast.success("Survey deleted");
        setIsDeleteOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        nativeButton={false}
        render={<Link href={`/admin/surveys/${surveyId}`} />}
      >
        <Pencil aria-hidden="true" />
        Edit
      </Button>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href={`/admin/surveys/${surveyId}/responses`} />}
      >
        <Inbox aria-hidden="true" />
        Responses
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={handleDuplicate}
        disabled={isPending}
      >
        <Copy aria-hidden="true" />
        Duplicate
      </Button>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogTrigger
          render={<Button type="button" variant="destructive" />}
        >
          <Trash2 aria-hidden="true" />
          Delete
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this survey?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{title}&rdquo; and all of its fields will be permanently
              deleted. This cannot be undone.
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
              {isPending ? "Deleting..." : "Delete survey"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
