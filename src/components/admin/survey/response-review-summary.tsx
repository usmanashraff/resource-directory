import Link from "next/link";
import type { ResponseForReview } from "@/features/survey/response-queries";

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** Who decided about a response, when, and what they said. */
export function ResponseReviewSummary({
  response,
}: {
  response: ResponseForReview;
}) {
  if (!response.reviewedAt) return null;

  const verb = response.status === "APPROVED" ? "Approved" : "Rejected";

  return (
    <div className="space-y-1 rounded-lg border bg-muted/40 p-4 text-sm">
      <p className="font-medium">
        {verb} on {dateFormatter.format(response.reviewedAt)}
        {response.reviewerName ? ` by ${response.reviewerName}` : ""}
      </p>
      {response.reviewNote ? (
        <p className="break-words whitespace-pre-line text-muted-foreground">
          {response.reviewNote}
        </p>
      ) : null}
      {response.resourceId ? (
        <p>
          <Link
            href="/admin/resources"
            className="text-primary underline-offset-4 hover:underline"
          >
            View in resources
          </Link>
        </p>
      ) : null}
    </div>
  );
}
