import type { ResponseListItem } from "@/features/survey/response-queries";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ResponseStatusBadge } from "./response-status-badge";

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function Categories({ categories }: { categories: string[] }) {
  if (categories.length === 0) {
    return <span className="text-muted-foreground">None</span>;
  }

  return (
    <span className="flex flex-wrap gap-1">
      {categories.map((category) => (
        <Badge key={category} variant="outline">
          {category}
        </Badge>
      ))}
    </span>
  );
}

type ResponseListProps = {
  items: ResponseListItem[];
  /** True when a search or filter is applied, so an empty list reads right. */
  filtered: boolean;
};

/** A table on wide screens and a stack of cards on narrow ones. */
export function ResponseList({ items, filtered }: ResponseListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">
          {filtered ? "No responses match" : "No responses yet"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {filtered
            ? "Try a different search or status."
            : "Responses appear here once someone submits the survey."}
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
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="max-w-xs truncate font-medium">
                  {item.title}
                </TableCell>
                <TableCell>
                  <Categories categories={item.categories} />
                </TableCell>
                <TableCell>{dateFormatter.format(item.submittedAt)}</TableCell>
                <TableCell>
                  <ResponseStatusBadge status={item.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <li key={item.id} className="space-y-2 rounded-xl border p-4">
            <p className="font-medium break-words">{item.title}</p>
            <Categories categories={item.categories} />
            <p className="text-sm text-muted-foreground">
              Submitted {dateFormatter.format(item.submittedAt)}
            </p>
            <ResponseStatusBadge status={item.status} />
          </li>
        ))}
      </ul>
    </>
  );
}
