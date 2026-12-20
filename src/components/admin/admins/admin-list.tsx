import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminListItem } from "@/features/admin/admin-queries";
import { AdminStatusBadge, RoleBadge } from "./role-status-badges";

export function AdminList({ admins }: { admins: AdminListItem[] }) {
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {admins.map((admin) => (
              <TableRow key={admin.id}>
                <TableCell className="font-medium">{admin.name}</TableCell>
                <TableCell>{admin.email}</TableCell>
                <TableCell>
                  <RoleBadge role={admin.role} />
                </TableCell>
                <TableCell>
                  <AdminStatusBadge status={admin.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-3 md:hidden">
        {admins.map((admin) => (
          <li key={admin.id} className="space-y-2 rounded-xl border p-4">
            <p className="font-medium break-words">{admin.name}</p>
            <p className="text-sm break-words text-muted-foreground">
              {admin.email}
            </p>
            <div className="flex flex-wrap gap-2">
              <RoleBadge role={admin.role} />
              <AdminStatusBadge status={admin.status} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
