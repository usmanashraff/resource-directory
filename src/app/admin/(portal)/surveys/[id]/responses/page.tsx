import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { ListPagination } from "@/components/admin/list-pagination";
import { ResponseAnswers } from "@/components/admin/survey/response-answers";
import { ResponseDetailSheet } from "@/components/admin/survey/response-detail-sheet";
import { ResponseReviewForm } from "@/components/admin/survey/response-review-form";
import { ResponseReviewSummary } from "@/components/admin/survey/response-review-summary";
import { ResponseStatusBadge } from "@/components/admin/survey/response-status-badge";
import { ResponseFilters } from "@/components/admin/survey/response-filters";
import { ResponseList } from "@/components/admin/survey/response-list";
import {
  buildResponsesQuery,
  parseResponseFilters,
} from "@/features/survey/response-filters";
import { getResponseSummary } from "@/features/survey/response-display";
import {
  countResponsesByStatus,
  getResponseForReview,
  getSurveyTitle,
  listResponses,
} from "@/features/survey/response-queries";
import { requireAdmin } from "@/lib/admin-auth";

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

export const metadata: Metadata = { title: "Responses" };

type ResponsesPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function ResponsesPage(props: ResponsesPageProps) {
  return (
    <AdminPage>
      <ResponsesContent {...props} />
    </AdminPage>
  );
}

async function ResponsesContent({ params, searchParams }: ResponsesPageProps) {
  await requireAdmin();

  const { id } = await params;
  const surveyId = Number(id);

  if (!Number.isInteger(surveyId) || surveyId < 1) notFound();

  const survey = await getSurveyTitle(surveyId);

  if (!survey) notFound();

  const basePath = `/admin/surveys/${survey.id}/responses`;
  const filters = parseResponseFilters(await searchParams);
  const [list, counts, detail] = await Promise.all([
    listResponses(survey.id, filters),
    countResponsesByStatus(survey.id),
    filters.view ? getResponseForReview(survey.id, filters.view) : null,
  ]);

  // A page past the end (for example after a filter) goes to the last page.
  if (filters.page > list.totalPages) {
    redirect(
      `${basePath}${buildResponsesQuery({ ...filters, page: list.totalPages })}`,
    );
  }

  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <Link
          href={`/admin/surveys/${survey.id}`}
          className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to survey
        </Link>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Responses</h1>
          <p className="text-muted-foreground break-words">{survey.title}</p>
        </div>
      </div>

      <ResponseFilters basePath={basePath} filters={filters} counts={counts} />

      <ResponseList
        items={list.items}
        filtered={filters.q !== "" || filters.status !== null}
        getViewHref={(id) =>
          `${basePath}${buildResponsesQuery({ ...filters, view: id })}`
        }
      />

      <ListPagination
        page={filters.page}
        totalPages={list.totalPages}
        getHref={(page) =>
          `${basePath}${buildResponsesQuery({ ...filters, page, view: null })}`
        }
      />

      {detail ? (
        <ResponseDetailSheet
          title={getResponseSummary(detail.definition, detail.answers).title}
          description={
            <span className="flex flex-wrap items-center gap-2">
              Submitted {dateFormatter.format(detail.submittedAt)}
              <ResponseStatusBadge status={detail.status} />
            </span>
          }
          closeHref={`${basePath}${buildResponsesQuery({ ...filters, view: null })}`}
        >
          <div className="mb-6">
            {detail.status === "PENDING" ? (
              <ResponseReviewForm responseId={detail.id} />
            ) : (
              <ResponseReviewSummary response={detail} />
            )}
          </div>
          <ResponseAnswers
            definition={detail.definition}
            answers={detail.answers}
            imagePath={detail.imagePath}
          />
        </ResponseDetailSheet>
      ) : null}
    </section>
  );
}
