import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PublicSurveyForm } from "@/components/survey/public-survey-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublishedSurvey } from "@/features/survey/public-survey-queries";

type SurveyPageProps = { params: Promise<{ id: string }> };

export default function SurveyPage({ params }: SurveyPageProps) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:py-12">
      <Suspense fallback={<SurveySkeleton />}>
        <SurveyContent params={params} />
      </Suspense>
    </main>
  );
}

async function SurveyContent({ params }: SurveyPageProps) {
  // Always read the latest published version, never a build-time copy.
  await connection();

  const { id } = await params;
  const surveyId = Number(id);

  if (!Number.isInteger(surveyId) || surveyId < 1) notFound();

  const published = await getPublishedSurvey(surveyId);

  if (!published) notFound();

  const { definition } = published;

  return (
    <PublicSurveyForm
      survey={{
        id: published.surveyId,
        versionId: published.versionId,
        title: definition.title,
        introText: definition.introText,
        deadlineText: definition.deadlineText,
        contactName: definition.contactName,
        contactEmail: definition.contactEmail,
        closingMessage: definition.closingMessage,
        termsText: definition.termsText,
      }}
      fields={definition.fields}
    />
  );
}

function SurveySkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading the survey">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}
