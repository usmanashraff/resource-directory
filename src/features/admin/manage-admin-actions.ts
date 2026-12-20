"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getActiveAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { getAdminChangeProblem, type AdminChange } from "./admin-change-rules";
import { canManageAdmins } from "./admin-permissions";
import { adminRoleSchema } from "./admin-schemas";

const idSchema = z.number().int().positive();

const updateSchema = z.object({
  id: idSchema,
  name: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(100, "Keep the name under 100 characters"),
  role: adminRoleSchema,
  status: z.enum(["ACTIVE", "DISABLED"]),
});

const notSignedIn = "Your session has expired. Sign in again.";
const notAllowed = "You do not have permission to manage admins.";
const notFound = "This admin no longer exists.";

class ChangeRefused extends Error {}

/**
 * Applies a change inside a serializable transaction, so two people removing
 * the last two owners at the same moment cannot both succeed.
 */
async function applyChange(
  actorId: number,
  targetId: number,
  change: AdminChange,
  write: (tx: Prisma.TransactionClient) => Promise<unknown>,
): Promise<ActionResult> {
  try {
    await prisma.$transaction(
      async (tx) => {
        const [actor, target, activeAdmins, activeOwners] = await Promise.all([
          tx.admin.findUnique({
            where: { id: actorId },
            select: { id: true, role: true, status: true },
          }),
          tx.admin.findUnique({
            where: { id: targetId },
            select: { id: true, role: true, status: true },
          }),
          tx.admin.count({ where: { status: "ACTIVE" } }),
          tx.admin.count({ where: { status: "ACTIVE", role: "OWNER" } }),
        ]);

        if (!actor || actor.status !== "ACTIVE") {
          throw new ChangeRefused(notSignedIn);
        }
        if (!target) throw new ChangeRefused(notFound);

        const problem = getAdminChangeProblem(actor, target, change, {
          activeAdmins,
          activeOwners,
        });

        if (problem) throw new ChangeRefused(problem);

        await write(tx);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (error instanceof ChangeRefused) return fail(error.message);

    // Two changes collided. Nothing was saved, so it is safe to try again.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return fail("Another change was happening at the same time. Try again.");
    }

    throw error;
  }

  revalidatePath("/admin/admins");
  return ok(null);
}

export async function updateAdminAction(input: unknown): Promise<ActionResult> {
  const actor = await getActiveAdmin();

  if (!actor) return fail(notSignedIn);
  if (!canManageAdmins(actor.role)) return fail(notAllowed);

  const parsed = updateSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    }

    return fail("Check the highlighted fields", fieldErrors);
  }

  const { id, name, role, status } = parsed.data;

  return applyChange(actor.id, id, { kind: "update", role, status }, (tx) =>
    tx.admin.update({ where: { id }, data: { name, role, status } }),
  );
}

export async function deleteAdminAction(id: unknown): Promise<ActionResult> {
  const actor = await getActiveAdmin();

  if (!actor) return fail(notSignedIn);
  if (!canManageAdmins(actor.role)) return fail(notAllowed);

  const parsed = idSchema.safeParse(id);

  if (!parsed.success) return fail(notFound);

  return applyChange(actor.id, parsed.data, { kind: "delete" }, (tx) =>
    tx.admin.delete({ where: { id: parsed.data } }),
  );
}
