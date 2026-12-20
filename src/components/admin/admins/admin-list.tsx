import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminListItem } from "@/features/admin/admin-queries";
import { AdminRowActions } from "./admin-row-actions";
import { AdminStatusBadge, RoleBadge } from "./role-status-badges";

type Role = "OWNER" | "ADMIN" | "EDITOR";

type AdminListProps = {
  admins: AdminListItem[];
  actorId: number;
  actorRole: Role;
  /** The roles the signed-in admin may give. */
  roles: Role[];
};

export function AdminList({
  admins,
  actorId,
  actorRole,
  roles,
}: AdminListProps) {
  // An admin cannot change an owner, so those rows have no buttons.
  function renderActions(admin: AdminListItem) {
    if (admin.role === "OWNER" && actorRole !== "OWNER") return null;

    return (
      <AdminRowActions
        // A new key resets the form when the saved values change.
        key={`${admin.name}-${admin.role}-${admin.status}`}
        id={admin.id}
        name={admin.name}
        email={admin.email}
        role={admin.role}
        status={admin.status}
        roles={roles}
        isSelf={admin.id === actorId}
      />
    );
  }

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {admins.map((admin) => (
              <TableRow key={admin.id}>
                <TableCell className="font-medium">
                  {admin.name}
                  {admin.id === actorId ? (
                    <span className="text-muted-foreground"> (you)</span>
                  ) : null}
                </TableCell>
                <TableCell>{admin.email}</TableCell>
                <TableCell>
                  <RoleBadge role={admin.role} />
                </TableCell>
                <TableCell>
                  <AdminStatusBadge status={admin.status} />
                </TableCell>
                <TableCell>{renderActions(admin)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {admins.map((admin) => (
          <li key={admin.id} className="space-y-3 rounded-xl border p-4">
            <div className="space-y-1">
              <p className="font-medium break-words">
                {admin.name}
                {admin.id === actorId ? (
                  <span className="text-muted-foreground"> (you)</span>
                ) : null}
              </p>
              <p className="text-sm break-words text-muted-foreground">
                {admin.email}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <RoleBadge role={admin.role} />
              <AdminStatusBadge status={admin.status} />
            </div>
            {renderActions(admin)}
          </li>
        ))}
      </ul>
    </>
  );
}
