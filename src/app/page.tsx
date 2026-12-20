import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ListPagination } from "@/components/admin/list-pagination";
import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { TrackCategoryView } from "@/components/analytics/track-category-view";
import { RegisterServiceWorker } from "@/components/pwa/register-service-worker";
import { ResponseAnswers } from "@/components/admin/survey/response-answers";
import { UrlSheet } from "@/components/admin/url-sheet";
import { DirectoryControls } from "@/components/directory/directory-controls";
import {
  DirectoryCard,
  DirectoryListRow,
} from "@/components/directory/directory-item";
import { DirectorySkeleton } from "@/components/directory/directory-skeleton";
import { SiteFooter } from "@/components/directory/site-footer";
import { SiteHeader } from "@/components/directory/site-header";
import {
  buildDirectoryQuery,
  parseDirectoryFilters,
} from "@/features/directory/directory-filters";
import {
  getDirectoryDetail,
  listDirectory,
  listDirectoryCategories,
} from "@/features/directory/directory-queries";

type HomeProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function Home({ searchParams }: HomeProps) {
  return (
    <>
      <PostHogProvider />
      <RegisterServiceWorker />
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold sm:text-3xl">
            Find a practice or provider
          </h1>
          <p className="text-muted-foreground">
            Browse approved resources, search by name, category or address, and
            see what is open now.
          </p>
        </div>
        <Suspense fallback={<DirectorySkeleton />}>
          <Directory searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Directory({ searchParams }: HomeProps) {
  // Opening hours and the daily order depend on the time of the request.
  await connection();

  const filters = parseDirectoryFilters(await searchParams);
  const [list, categories, detail] = await Promise.all([
    listDirectory(filters),
    listDirectoryCategories(),
    filters.more ? getDirectoryDetail(filters.more) : null,
  ]);

  if (filters.page > list.totalPages) {
    redirect(`/${buildDirectoryQuery({ ...filters, page: list.totalPages })}`);
  }

  const now = new Date();
  const isFiltered = filters.q !== "" || filters.categoryId !== null;
  const Item = filters.view === "list" ? DirectoryListRow : DirectoryCard;

  return (
    <div className="space-y-6">
      <DirectoryControls filters={filters} categories={categories} />

      <p aria-live="polite" className="text-sm text-muted-foreground">
        {list.total} {list.total === 1 ? "resource" : "resources"}
        {isFiltered ? " match your search" : ""}
      </p>

      {list.items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">
            {isFiltered ? "No resources match" : "No resources yet"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isFiltered
              ? "Try a different search or category."
              : "Check back soon."}
          </p>
        </div>
      ) : (
        <ul
          className={
            filters.view === "list"
              ? "space-y-4"
              : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          }
        >
          {list.items.map((item) => (
            <li key={item.id} className="min-w-0">
              <Item
                item={item}
                now={now}
                readMoreHref={`/${buildDirectoryQuery({ ...filters, more: item.id })}`}
              />
            </li>
          ))}
        </ul>
      )}

      {detail ? (
        <TrackCategoryView
          resourceId={filters.more!}
          categories={detail.categories}
        />
      ) : null}

      {detail ? (
        <UrlSheet
          title={detail.name}
          description="Everything this resource shared with us."
          closeHref={`/${buildDirectoryQuery({ ...filters, more: null })}`}
        >
          <ResponseAnswers
            definition={detail.definition}
            answers={detail.answers}
            imagePath={detail.imagePath}
          />
        </UrlSheet>
      ) : null}

      <ListPagination
        page={filters.page}
        totalPages={list.totalPages}
        getHref={(page) =>
          `/${buildDirectoryQuery({ ...filters, page, more: null })}`
        }
      />
    </div>
  );
}
