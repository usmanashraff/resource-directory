import { prisma } from "@/lib/prisma";

export function listAdmins() {
  return prisma.admin.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });
}

export type AdminListItem = Awaited<ReturnType<typeof listAdmins>>[number];

/** Invitations that have not been accepted, newest first. */
export function listOpenInvitations() {
  return prisma.adminInvitation.findMany({
    where: { usedAt: null },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      createdAt: true,
      invitedBy: { select: { name: true } },
    },
  });
}

export type OpenInvitation = Awaited<
  ReturnType<typeof listOpenInvitations>
>[number];
