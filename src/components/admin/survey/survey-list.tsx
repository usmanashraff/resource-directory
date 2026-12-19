import type { SurveyListItem } from "@/features/survey/survey-queries";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SurveyRowActions } from "./survey-row-actions";
import { SurveyStatusBadge } from "./survey-status-badge";

const dateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function fieldCountLabel(count: number) {
  return `${count} ${count === 1 ? "field" : "fields"}`;
}

export function SurveyList({ surveys }: { surveys: SurveyListItem[] }) {
  if (surveys.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">No surveys yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Create your first survey to start collecting resources.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Fields</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {surveys.map((survey) => (
              <TableRow key={survey.id}>
                <TableCell className="max-w-xs truncate font-medium">
                  {survey.title}
                </TableCell>
                <TableCell>
                  <SurveyStatusBadge status={survey.status} />
                </TableCell>
                <TableCell>{survey._count.fields}</TableCell>
                <TableCell>{dateFormatter.format(survey.updatedAt)}</TableCell>
                <TableCell>
                  <SurveyRowActions surveyId={survey.id} title={survey.title} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {surveys.map((survey) => (
          <li key={survey.id} className="space-y-3 rounded-xl border p-4">
            <div className="space-y-1">
              <p className="font-medium break-words">{survey.title}</p>
              <p className="text-sm text-muted-foreground">
                {fieldCountLabel(survey._count.fields)} &middot; Updated{" "}
                {dateFormatter.format(survey.updatedAt)}
              </p>
              <SurveyStatusBadge status={survey.status} />
            </div>
            <SurveyRowActions surveyId={survey.id} title={survey.title} />
          </li>
        ))}
      </ul>
    </>
  );
}
