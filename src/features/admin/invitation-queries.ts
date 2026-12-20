import { prisma } from "@/lib/prisma";
import { hashInvitationToken } from "./invitation-token";

export type InvitationState =
  | { status: "valid"; email: string; role: "OWNER" | "ADMIN" | "EDITOR" }
  | { status: "invalid" | "used" | "expired" };

// Tokens are 32 random bytes in base64url. Anything else cannot be one.
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

/** What an invitation link currently is, without changing anything. */
export async function getInvitationState(
  token: string,
): Promise<InvitationState> {
  if (!tokenPattern.test(token)) return { status: "invalid" };

  const invitation = await prisma.adminInvitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    select: { email: true, role: true, usedAt: true, expiresAt: true },
  });

  if (!invitation) return { status: "invalid" };
  if (invitation.usedAt) return { status: "used" };
  if (invitation.expiresAt <= new Date()) return { status: "expired" };

  return { status: "valid", email: invitation.email, role: invitation.role };
}

export { tokenPattern };
