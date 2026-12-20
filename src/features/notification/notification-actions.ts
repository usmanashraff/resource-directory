"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getActiveAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const idSchema = z.number().int().positive();

/** Marks one of the signed-in admin's own notifications as read. */
export async function markNotificationReadAction(
  id: unknown,
): Promise<ActionResult> {
  const admin = await getActiveAdmin();

  if (!admin) return fail("Your session has expired. Sign in again.");

  const parsed = idSchema.safeParse(id);

  if (!parsed.success) return fail("This notification no longer exists.");

  // The admin id in the filter means nobody can mark someone else's.
  await prisma.notification.updateMany({
    where: { id: parsed.data, adminId: admin.id, readAt: null },
    data: { readAt: new Date() },
  });

  revalidatePath("/admin", "layout");
  return ok(null);
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const admin = await getActiveAdmin();

  if (!admin) return fail("Your session has expired. Sign in again.");

  await prisma.notification.updateMany({
    where: { adminId: admin.id, readAt: null },
    data: { readAt: new Date() },
  });

  revalidatePath("/admin", "layout");
  return ok(null);
}
