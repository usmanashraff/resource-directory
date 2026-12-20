import { prisma } from "@/lib/prisma";

/** The numbers that describe the directory right now, whatever the period. */
export async function getDashboardCounts() {
  const [resources, pendingResponses, admins] = await Promise.all([
    prisma.resource.count(),
    prisma.surveyResponse.count({ where: { status: "PENDING" } }),
    prisma.admin.count(),
  ]);

  return { resources, pendingResponses, admins };
}

/** Years to offer in the filter: from the first recorded event to this year. */
export async function listDashboardYears(now = new Date()) {
  const thisYear = now.getUTCFullYear();
  const first = await prisma.analyticsEvent.findFirst({
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  const firstYear = Math.min(
    first?.createdAt.getUTCFullYear() ?? thisYear,
    thisYear,
  );

  return Array.from(
    { length: thisYear - firstYear + 1 },
    (_, index) => thisYear - index,
  );
}
