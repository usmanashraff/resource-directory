import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { CategoryUsageCard } from "@/components/admin/dashboard/category-usage-card";
import { DashboardFilters } from "@/components/admin/dashboard/dashboard-filters";
import { SessionsCard } from "@/components/admin/dashboard/sessions-card";
import { StatCard } from "@/components/admin/dashboard/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { parseDateRange } from "@/features/dashboard/date-range";
import {
  getDashboardCounts,
  listDashboardYears,
} from "@/features/dashboard/dashboard-queries";
import { requireAdmin } from "@/lib/admin-auth";

type DashboardPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function AdminDashboardPage({
  searchParams,
}: DashboardPageProps) {
  return (
    <AdminPage>
      <DashboardContent searchParams={searchParams} />
    </AdminPage>
  );
}

const numberFormatter = new Intl.NumberFormat("en-US");

async function DashboardContent({ searchParams }: DashboardPageProps) {
  // Layouts are not re-rendered on client navigations, so every page must
  // verify the session itself.
  const admin = await requireAdmin();
  const now = new Date();
  const range = parseDateRange(await searchParams, now);
  const [counts, years] = await Promise.all([
    getDashboardCounts(),
    listDashboardYears(now),
  ]);

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {admin.name}. Period: {range.label}.
        </p>
      </div>

      <DashboardFilters range={range} years={years} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          <SessionsCard range={range} />
        </Suspense>
        <StatCard title="Total resources" description="Shown and hidden">
          {numberFormatter.format(counts.resources)}
        </StatCard>
        <StatCard title="Pending responses" description="Waiting for review">
          {numberFormatter.format(counts.pendingResponses)}
        </StatCard>
        <StatCard title="Total admins" description="Active and disabled">
          {numberFormatter.format(counts.admins)}
        </StatCard>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <CategoryUsageCard range={range} />
      </Suspense>
    </section>
  );
}
