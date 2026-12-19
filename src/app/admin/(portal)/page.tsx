import { AdminPage } from "@/components/admin/admin-page";
import { requireAdmin } from "@/lib/admin-auth";

export default function AdminDashboardPage() {
  return (
    <AdminPage>
      <DashboardContent />
    </AdminPage>
  );
}

async function DashboardContent() {
  // Layouts are not re-rendered on client navigations, so every page must
  // verify the session itself.
  const admin = await requireAdmin();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-muted-foreground">Welcome back, {admin.name}.</p>
    </section>
  );
}
