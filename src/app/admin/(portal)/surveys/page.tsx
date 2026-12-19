import { AdminPage } from "@/components/admin/admin-page";
import { requireAdmin } from "@/lib/admin-auth";

export default function AdminSurveyPage() {
  return (
    <AdminPage>
      <SurveyContent />
    </AdminPage>
  );
}

async function SurveyContent() {
  await requireAdmin();

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold">Survey</h1>
      <p className="text-muted-foreground">This section is coming soon.</p>
    </section>
  );
}
