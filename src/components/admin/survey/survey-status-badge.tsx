import type { SurveyStatus } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";

const statusLabels: Record<SurveyStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  UNPUBLISHED: "Unpublished",
};

const statusVariants: Record<
  SurveyStatus,
  "default" | "secondary" | "outline"
> = {
  DRAFT: "secondary",
  PUBLISHED: "default",
  UNPUBLISHED: "outline",
};

export function SurveyStatusBadge({ status }: { status: SurveyStatus }) {
  return <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>;
}
