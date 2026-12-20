"use server";

import { hash } from "bcryptjs";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getClientIp } from "@/lib/client-ip";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { acceptInvitationSchema } from "./admin-schemas";
import { hashInvitationToken } from "./invitation-token";
import { tokenPattern } from "./invitation-queries";

const bcryptRounds = 12;

const messages = {
  invalid: "This invitation link is not valid.",
  used: "This invitation has already been used.",
  expired: "This invitation has expired. Ask for a new one.",
};

class InvitationProblem extends Error {
  constructor(readonly kind: keyof typeof messages | "taken") {
    super(kind);
  }
}

/**
 * Turns an invitation into an admin. The invitation is claimed and the admin
 * created in one transaction, so a link can only ever be used once, even if
 * it is submitted twice at the same moment.
 */
export async function acceptInvitationAction(
  token: string,
  input: unknown,
): Promise<ActionResult> {
  const ip = await getClientIp();

  if (!rateLimit(`invite-accept:${ip}`, 10, 15 * 60 * 1000).allowed) {
    return fail("Too many attempts. Try again in a few minutes.");
  }

  if (typeof token !== "string" || !tokenPattern.test(token)) {
    return fail(messages.invalid);
  }

  const parsed = acceptInvitationSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    }

    return fail("Check the highlighted fields", fieldErrors);
  }

  // Slow on purpose, so it happens before the transaction opens.
  const passwordHash = await hash(parsed.data.password, bcryptRounds);

  try {
    await prisma.$transaction(async (tx) => {
      const invitation = await tx.adminInvitation.findUnique({
        where: { tokenHash: hashInvitationToken(token) },
      });

      if (!invitation) throw new InvitationProblem("invalid");
      if (invitation.usedAt) throw new InvitationProblem("used");
      if (invitation.expiresAt <= new Date()) {
        throw new InvitationProblem("expired");
      }

      // Only one of two simultaneous submissions can flip this from unused.
      const claimed = await tx.adminInvitation.updateMany({
        where: { id: invitation.id, usedAt: null },
        data: { usedAt: new Date() },
      });

      if (claimed.count === 0) throw new InvitationProblem("used");

      const existing = await tx.admin.findFirst({
        where: { email: { equals: invitation.email, mode: "insensitive" } },
        select: { id: true },
      });

      if (existing) throw new InvitationProblem("taken");

      await tx.admin.create({
        data: {
          email: invitation.email,
          name: parsed.data.name,
          passwordHash,
          role: invitation.role,
          status: "ACTIVE",
        },
      });
    });
  } catch (error) {
    if (error instanceof InvitationProblem) {
      return fail(
        error.kind === "taken"
          ? "An admin with this email already exists."
          : messages[error.kind],
      );
    }

    throw error;
  }

  return ok(null);
}
