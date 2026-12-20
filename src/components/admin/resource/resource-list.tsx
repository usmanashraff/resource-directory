import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ResourceListItem } from "@/features/resource/resource-queries";
import { ResourceRowActions } from "./resource-row-actions";

type ResourceListProps = {
  items: ResourceListItem[];
  filtered: boolean;
  getEditHref: (id: number) => string;
};

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge variant={isActive ? "default" : "secondary"}>
      {isActive ? "Shown" : "Hidden"}
    </Badge>
  );
}

function Categories({ names }: { names: string[] }) {
  return names.length > 0 ? (
    <span className="break-words">{names.join(", ")}</span>
  ) : (
    <span className="text-muted-foreground">None</span>
  );
}

export function ResourceList({
  items,
  filtered,
  getEditHref,
}: ResourceListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">
          {filtered ? "No resources match" : "No resources yet"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {filtered
            ? "Try a different search or category."
            : "A resource appears here when you approve a response."}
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
              <TableHead>Categories</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="max-w-xs whitespace-normal">
                  <div className="font-medium break-words">{item.name}</div>
                  <div className="text-sm break-words text-muted-foreground">
                    {item.address}
                    {item.hasLocation ? "" : " (no map position)"}
                  </div>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <Categories names={item.categories} />
                </TableCell>
                <TableCell>
                  <StatusBadge isActive={item.isActive} />
                </TableCell>
                <TableCell>
                  <ResourceRowActions
                    id={item.id}
                    name={item.name}
                    isActive={item.isActive}
                    editHref={getEditHref(item.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <li key={item.id} className="space-y-3 rounded-xl border p-4">
            <div>
              <p className="font-medium break-words">{item.name}</p>
              <p className="text-sm break-words text-muted-foreground">
                {item.address}
                {item.hasLocation ? "" : " (no map position)"}
              </p>
            </div>
            <p className="text-sm">
              <Categories names={item.categories} />
            </p>
            <StatusBadge isActive={item.isActive} />
            <ResourceRowActions
              id={item.id}
              name={item.name}
              isActive={item.isActive}
              editHref={getEditHref(item.id)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
