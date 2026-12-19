import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { CreateSurveyDialog } from "@/components/admin/survey/create-survey-dialog";
import { SurveyList } from "@/components/admin/survey/survey-list";
import { listSurveys } from "@/features/survey/survey-queries";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "Surveys" };

export default function AdminSurveysPage() {
  return (
    <AdminPage>
      <SurveysContent />
    </AdminPage>
  );
}

async function SurveysContent() {
  await requireAdmin();
  const surveys = await listSurveys();

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Surveys</h1>
          <p className="text-muted-foreground">
            Create and manage the surveys that collect resources.
          </p>
        </div>
        <CreateSurveyDialog />
      </div>

      <SurveyList surveys={surveys} />
    </section>
  );
}
