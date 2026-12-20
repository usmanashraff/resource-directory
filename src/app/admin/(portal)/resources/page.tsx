import { redirect } from "next/navigation";
import { AdminPage } from "@/components/admin/admin-page";
import { ListPagination } from "@/components/admin/list-pagination";
import { ResourceEditForm } from "@/components/admin/resource/resource-edit-form";
import { ResourceFilters } from "@/components/admin/resource/resource-filters";
import { ResourceList } from "@/components/admin/resource/resource-list";
import { UrlSheet } from "@/components/admin/url-sheet";
import {
  buildResourcesQuery,
  parseResourceFilters,
} from "@/features/resource/resource-filters";
import {
  getResourceForEdit,
  listCategories,
  listResources,
} from "@/features/resource/resource-queries";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata = { title: "Resources" };

type ResourcesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function AdminResourcesPage({
  searchParams,
}: ResourcesPageProps) {
  return (
    <AdminPage>
      <ResourcesContent searchParams={searchParams} />
    </AdminPage>
  );
}

const basePath = "/admin/resources";

async function ResourcesContent({ searchParams }: ResourcesPageProps) {
  await requireAdmin();

  const filters = parseResourceFilters(await searchParams);
  const [list, categories, editing] = await Promise.all([
    listResources(filters),
    listCategories(),
    filters.edit ? getResourceForEdit(filters.edit) : null,
  ]);

  if (filters.page > list.totalPages) {
    redirect(
      `${basePath}${buildResourcesQuery({ ...filters, page: list.totalPages })}`,
    );
  }

  if (filters.edit && !editing) {
    redirect(`${basePath}${buildResourcesQuery({ ...filters, edit: null })}`);
  }

  const closeHref = `${basePath}${buildResourcesQuery({ ...filters, edit: null })}`;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Resources</h1>
        <p className="text-muted-foreground">
          {list.total} {list.total === 1 ? "resource" : "resources"} in the
          directory.
        </p>
      </div>

      <ResourceFilters
        basePath={basePath}
        filters={filters}
        categories={categories}
      />

      <ResourceList
        items={list.items}
        filtered={filters.q !== "" || filters.categoryId !== null}
        getEditHref={(id) =>
          `${basePath}${buildResourcesQuery({ ...filters, edit: id })}`
        }
      />

      <ListPagination
        page={filters.page}
        totalPages={list.totalPages}
        getHref={(page) =>
          `${basePath}${buildResourcesQuery({ ...filters, page, edit: null })}`
        }
      />

      {editing ? (
        <UrlSheet
          title={editing.name}
          description="Change what is shown for this resource."
          closeHref={closeHref}
        >
          <ResourceEditForm
            key={editing.id}
            resource={editing}
            categories={categories}
            closeHref={closeHref}
          />
        </UrlSheet>
      ) : null}
    </section>
  );
}
