"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveAdmin, type ActiveAdmin } from "@/lib/admin-auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { sendMail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { canAssignRole, canManageAdmins } from "./admin-permissions";
import { inviteInputSchema } from "./admin-schemas";
import { buildInvitationEmail } from "./invitation-email";
import {
  buildInvitationLink,
  createInvitationToken,
  getInvitationExpiry,
  hashInvitationToken,
  invitationHoursValid,
} from "./invitation-token";

const idSchema = z.number().int().positive();
const notSignedIn = "Your session has expired. Sign in again.";
const notAllowed = "You do not have permission to manage admins.";
const notFound = "This invitation no longer exists.";

export type InviteResult = {
  /** False when the email could not be sent. */
  emailSent: boolean;
  /** Only given when the email failed, so the inviter can pass it on. */
  link: string | null;
};

async function getInviter(): Promise<ActiveAdmin | null> {
  const admin = await getActiveAdmin();

  return admin && canManageAdmins(admin.role) ? admin : null;
}

/** Emails the link, or hands it back to the inviter when that fails. */
async function deliver(
  email: string,
  role: "OWNER" | "ADMIN" | "EDITOR",
  token: string,
  inviterName: string,
): Promise<InviteResult> {
  const link = buildInvitationLink(token);
  const sent = await sendMail(
    buildInvitationEmail({
      to: email,
      link,
      role,
      inviterName,
      hoursValid: invitationHoursValid,
    }),
  );

  return sent.ok ? { emailSent: true, link: null } : { emailSent: false, link };
}

export async function inviteAdminAction(
  input: unknown,
): Promise<ActionResult<InviteResult>> {
  const actor = await getActiveAdmin();

  if (!actor) return fail(notSignedIn);
  if (!canManageAdmins(actor.role)) return fail(notAllowed);

  const parsed = inviteInputSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    }

    return fail("Check the highlighted fields", fieldErrors);
  }

  const { email, role } = parsed.data;

  if (!canAssignRole(actor.role, role)) {
    return fail("Only an owner can invite someone as an owner.", {
      role: "Choose a different role",
    });
  }

  if (!rateLimit(`invite:${actor.id}`, 20, 60 * 60 * 1000).allowed) {
    return fail("You have sent a lot of invitations. Try again later.");
  }

  const existingAdmin = await prisma.admin.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });

  if (existingAdmin) {
    return fail("This person is already an admin.", {
      email: "Already an admin",
    });
  }

  const now = new Date();
  const pending = await prisma.adminInvitation.findFirst({
    where: { email, usedAt: null, expiresAt: { gt: now } },
    select: { id: true },
  });

  if (pending) {
    return fail("This person already has an invitation. Resend it instead.", {
      email: "Already invited",
    });
  }

  const token = createInvitationToken();

  await prisma.$transaction([
    // An expired, unused invitation for the same email is replaced.
    prisma.adminInvitation.deleteMany({ where: { email, usedAt: null } }),
    prisma.adminInvitation.create({
      data: {
        email,
        role,
        tokenHash: hashInvitationToken(token),
        expiresAt: getInvitationExpiry(now),
        invitedById: actor.id,
      },
    }),
  ]);

  const result = await deliver(email, role, token, actor.name);

  revalidatePath("/admin/admins");
  return ok(result);
}

/** A new link for an invitation that is still waiting. The old one stops working. */
export async function resendInvitationAction(
  id: unknown,
): Promise<ActionResult<InviteResult>> {
  const actor = await getInviter();

  if (!actor) return fail(notAllowed);

  const invitationId = idSchema.safeParse(id);

  if (!invitationId.success) return fail(notFound);

  const invitation = await prisma.adminInvitation.findFirst({
    where: { id: invitationId.data, usedAt: null },
    select: { id: true, email: true, role: true },
  });

  if (!invitation) return fail(notFound);

  if (!canAssignRole(actor.role, invitation.role)) return fail(notAllowed);

  if (!rateLimit(`invite:${actor.id}`, 20, 60 * 60 * 1000).allowed) {
    return fail("You have sent a lot of invitations. Try again later.");
  }

  const token = createInvitationToken();

  await prisma.adminInvitation.update({
    where: { id: invitation.id },
    data: {
      tokenHash: hashInvitationToken(token),
      expiresAt: getInvitationExpiry(),
      invitedById: actor.id,
    },
  });

  const result = await deliver(
    invitation.email,
    invitation.role,
    token,
    actor.name,
  );

  revalidatePath("/admin/admins");
  return ok(result);
}

export async function revokeInvitationAction(
  id: unknown,
): Promise<ActionResult> {
  const actor = await getInviter();

  if (!actor) return fail(notAllowed);

  const invitationId = idSchema.safeParse(id);

  if (!invitationId.success) return fail(notFound);

  const invitation = await prisma.adminInvitation.findFirst({
    where: { id: invitationId.data, usedAt: null },
    select: { role: true },
  });

  if (!invitation) return fail(notFound);

  if (!canAssignRole(actor.role, invitation.role)) return fail(notAllowed);

  await prisma.adminInvitation.deleteMany({
    where: { id: invitationId.data, usedAt: null },
  });

  revalidatePath("/admin/admins");
  return ok(null);
}
