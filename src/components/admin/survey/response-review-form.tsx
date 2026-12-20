"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reviewResponseAction } from "@/features/resource/review-actions";

type Decision = "APPROVE" | "REJECT";

/** Approve or reject a pending response, with an optional note. */
export function ResponseReviewForm({ responseId }: { responseId: number }) {
  const router = useRouter();
  const noteId = useId();
  const [note, setNote] = useState("");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [isPending, startTransition] = useTransition();

  function review(next: Decision) {
    setDecision(next);
    startTransition(async () => {
      const result = await reviewResponseAction({
        responseId,
        decision: next,
        note,
      });

      if (!result.ok) {
        toast.error(result.error);
        // The response may have been reviewed by someone else: show it as is.
        router.refresh();
        return;
      }

      toast.success(
        result.data.status === "APPROVED"
          ? "Response approved and added to the resources"
          : "Response rejected",
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="space-y-1.5">
        <Label htmlFor={noteId}>Note (optional)</Label>
        <Textarea
          id={noteId}
          value={note}
          maxLength={500}
          disabled={isPending}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Why was it approved or rejected?"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button disabled={isPending} onClick={() => review("APPROVE")}>
          <Check aria-hidden="true" />
          {isPending && decision === "APPROVE" ? "Approving..." : "Approve"}
        </Button>
        <Button
          variant="destructive"
          disabled={isPending}
          onClick={() => review("REJECT")}
        >
          <X aria-hidden="true" />
          {isPending && decision === "REJECT" ? "Rejecting..." : "Reject"}
        </Button>
      </div>
    </div>
  );
}
