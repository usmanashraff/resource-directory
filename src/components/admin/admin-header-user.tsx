import { requireAdmin } from "@/lib/admin-auth";

export async function AdminHeaderUser() {
  const admin = await requireAdmin();

  return (
    <p className="hidden min-w-0 text-right text-sm sm:block">
      <span className="block truncate font-medium">{admin.name}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {admin.role}
      </span>
    </p>
  );
}
