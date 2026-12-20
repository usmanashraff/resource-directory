import { Badge } from "@/components/ui/badge";

const roleLabels = { OWNER: "Owner", ADMIN: "Admin", EDITOR: "Editor" };

export function RoleBadge({ role }: { role: keyof typeof roleLabels }) {
  return <Badge variant="outline">{roleLabels[role]}</Badge>;
}

export function AdminStatusBadge({
  status,
}: {
  status: "ACTIVE" | "DISABLED";
}) {
  return (
    <Badge variant={status === "ACTIVE" ? "default" : "secondary"}>
      {status === "ACTIVE" ? "Active" : "Disabled"}
    </Badge>
  );
}
