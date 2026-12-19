"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import type { SurveyStatus } from "@/generated/prisma/enums";
import {
  publishSurveyAction,
  unpublishSurveyAction,
} from "@/features/survey/survey-actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SurveyStatusBadge } from "./survey-status-badge";

export type PublishInfo = {
  latestVersion: number | null;
  publishedAt: string | null;
  hasChanges: boolean;
  problems: string[];
};

type SurveyPublishPanelProps = {
  surveyId: number;
  status: SurveyStatus;
  info: PublishInfo;
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function subscribeNothing() {
  return () => {};
}

export function SurveyPublishPanel({
  surveyId,
  status,
  info,
}: SurveyPublishPanelProps) {
  const [problems, setProblems] = useState<string[]>([]);
  const [isUnpublishOpen, setIsUnpublishOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  // The link needs the site address, which only the browser knows.
  const origin = useSyncExternalStore(
    subscribeNothing,
    () => window.location.origin,
    () => "",
  );

  const isPublished = status === "PUBLISHED";
  const shareUrl = `${origin}/survey/${surveyId}`;
  const shownProblems = problems.length > 0 ? problems : info.problems;
  const canPublish = !isPublished || info.hasChanges;

  function handlePublish() {
    startTransition(async () => {
      const result = await publishSurveyAction(surveyId);

      if (result.ok) {
        setProblems([]);
        toast.success(`Published as version ${result.data.version}`);
        return;
      }

      setProblems(result.problems ?? []);
      toast.error(result.error);
    });
  }

  function handleUnpublish() {
    startTransition(async () => {
      const result = await unpublishSurveyAction(surveyId);

      if (result.ok) {
        toast.success("Survey unpublished");
        setIsUnpublishOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy. Select the link and copy it by hand.");
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-2 rounded-xl border p-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold">Status</h2>
          <SurveyStatusBadge status={status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {info.latestVersion !== null && info.publishedAt
            ? `Latest version: ${info.latestVersion}, published ${dateFormatter.format(new Date(info.publishedAt))}.`
            : "This survey has never been published."}
        </p>
        {isPublished && info.hasChanges ? (
          <p className="text-sm font-medium">
            You have changes that are not published yet. Respondents still see
            the latest published version.
          </p>
        ) : null}
        {isPublished && !info.hasChanges ? (
          <p className="text-sm text-muted-foreground">
            Everything is published. There are no newer changes.
          </p>
        ) : null}
      </div>

      {shownProblems.length > 0 ? (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4"
        >
          <p className="font-medium text-destructive">
            Fix these before publishing
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {shownProblems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          onClick={handlePublish}
          disabled={isPending || !canPublish}
        >
          {isPublished ? "Publish changes" : "Publish survey"}
        </Button>
        {isPublished ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsUnpublishOpen(true)}
            disabled={isPending}
          >
            Unpublish
          </Button>
        ) : null}
      </div>

      {isPublished ? (
        <div className="space-y-2">
          <Label htmlFor="survey-share-link">Shareable link</Label>
          <div className="flex gap-2">
            <Input id="survey-share-link" value={shareUrl} readOnly />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleCopy}
              aria-label="Copy link"
            >
              <Copy aria-hidden="true" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Anyone with this link can fill in the survey.
          </p>
        </div>
      ) : null}

      <AlertDialog open={isUnpublishOpen} onOpenChange={setIsUnpublishOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unpublish this survey?</AlertDialogTitle>
            <AlertDialogDescription>
              The shareable link will stop accepting responses. Existing
              responses and versions are kept, and you can publish again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={handleUnpublish}
              disabled={isPending}
            >
              {isPending ? "Unpublishing..." : "Unpublish"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
