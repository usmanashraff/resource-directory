import type { ResponseStatus } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";

const labels: Record<ResponseStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const variants: Record<
  ResponseStatus,
  "default" | "secondary" | "destructive"
> = {
  PENDING: "secondary",
  APPROVED: "default",
  REJECTED: "destructive",
};

export function ResponseStatusBadge({ status }: { status: ResponseStatus }) {
  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}
