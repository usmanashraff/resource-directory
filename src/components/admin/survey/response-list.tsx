import Link from "next/link";
import { Eye } from "lucide-react";
import type { ResponseListItem } from "@/features/survey/response-queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  /** The address that opens one response in the detail sheet. */
  getViewHref: (id: number) => string;
};

/** A table on wide screens and a stack of cards on narrow ones. */
function ViewButton({ href, title }: { href: string; title: string }) {
  return (
    <Button
      variant="outline"
      nativeButton={false}
      render={<Link href={href} scroll={false} />}
    >
      <Eye aria-hidden="true" />
      View<span className="sr-only"> {title}</span>
    </Button>
  );
}

export function ResponseList({
  items,
  filtered,
  getViewHref,
}: ResponseListProps) {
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
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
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
                <TableCell>
                  <ViewButton href={getViewHref(item.id)} title={item.title} />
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
            <div>
              <ResponseStatusBadge status={item.status} />
            </div>
            <ViewButton href={getViewHref(item.id)} title={item.title} />
          </li>
        ))}
      </ul>
    </>
  );
}
