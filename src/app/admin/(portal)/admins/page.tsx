import { AdminPage } from "@/components/admin/admin-page";
import { requireAdmin } from "@/lib/admin-auth";

export default function AdminAdminsPage() {
  return (
    <AdminPage>
      <AdminsContent />
    </AdminPage>
  );
}

async function AdminsContent() {
  await requireAdmin();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold">Admins</h1>
      <p className="text-muted-foreground">This section is coming soon.</p>
    </section>
  );
}
