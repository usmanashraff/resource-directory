import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage } from "@/components/admin/admin-page";
import { SurveyEditor } from "@/components/admin/survey/survey-editor";
import { SurveyStatusBadge } from "@/components/admin/survey/survey-status-badge";
import {
  buildSurveyDefinition,
  canonicalJson,
} from "@/features/survey/survey-definition";
import { getSurveyForEditor } from "@/features/survey/survey-queries";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "Edit survey" };

type EditSurveyPageProps = { params: Promise<{ id: string }> };

export default function EditSurveyPage({ params }: EditSurveyPageProps) {
  return (
    <AdminPage>
      <EditSurveyContent params={params} />
    </AdminPage>
  );
}

async function EditSurveyContent({ params }: EditSurveyPageProps) {
  await requireAdmin();

  const { id } = await params;
  const surveyId = Number(id);

  if (!Number.isInteger(surveyId) || surveyId < 1) notFound();

  const survey = await getSurveyForEditor(surveyId);

  if (!survey) notFound();

  const built = buildSurveyDefinition(survey);
  const latest = survey.versions[0];
  const publishInfo = {
    latestVersion: latest?.version ?? null,
    publishedAt: latest?.publishedAt.toISOString() ?? null,
    hasChanges:
      !built.ok ||
      !latest ||
      canonicalJson(latest.definition) !== canonicalJson(built.definition),
    problems: built.ok ? [] : built.problems,
  };

  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/admin/surveys"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All surveys
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold break-words">{survey.title}</h1>
          <SurveyStatusBadge status={survey.status} />
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/admin/surveys/${survey.id}/responses`} />}
          >
            <Inbox aria-hidden="true" />
            Responses
          </Button>
        </div>
      </div>

      <SurveyEditor survey={survey} publishInfo={publishInfo} />
    </section>
  );
}
