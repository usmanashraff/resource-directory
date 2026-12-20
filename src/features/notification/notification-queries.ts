import { prisma } from "@/lib/prisma";

export function countUnreadNotifications(adminId: number) {
  return prisma.notification.count({ where: { adminId, readAt: null } });
}

const pageSize = 50;

/** The newest notifications for one admin, unread ones are flagged. */
export function listNotifications(adminId: number) {
  return prisma.notification.findMany({
    where: { adminId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: pageSize,
    select: {
      id: true,
      title: true,
      body: true,
      href: true,
      readAt: true,
      createdAt: true,
    },
  });
}

export type NotificationItem = Awaited<
  ReturnType<typeof listNotifications>
>[number];
