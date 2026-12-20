import { StatCard } from "@/components/admin/dashboard/stat-card";
import type { DateRange } from "@/features/dashboard/date-range";
import { getWebsiteSessions } from "@/features/dashboard/posthog-sessions";

const numberFormatter = new Intl.NumberFormat("en-US");

export async function SessionsCard({ range }: { range: DateRange }) {
  const sessions = await getWebsiteSessions(range);

  if (!sessions.available) {
    return (
      <StatCard title="Website sessions" description={sessions.reason}>
        <span className="text-muted-foreground">Unavailable</span>
      </StatCard>
    );
  }

  return (
    <StatCard title="Website sessions" description={range.label}>
      {numberFormatter.format(sessions.count)}
    </StatCard>
  );
}
