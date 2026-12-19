import { AdminPage } from "@/components/admin/admin-page";
import { requireAdmin } from "@/lib/admin-auth";

export default function AdminResourcesPage() {
  return (
    <AdminPage>
      <ResourcesContent />
    </AdminPage>
  );
}

async function ResourcesContent() {
  await requireAdmin();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold">Resources</h1>
      <p className="text-muted-foreground">This section is coming soon.</p>
    </section>
  );
}
