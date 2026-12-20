import { createHash, randomBytes } from "node:crypto";

export const invitationHoursValid = 48;

/** A new random token, 32 bytes, safe to put in a link. */
export function createInvitationToken() {
  return randomBytes(32).toString("base64url");
}

/** The only form of a token that is stored. */
export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function getInvitationExpiry(from = new Date()) {
  return new Date(from.getTime() + invitationHoursValid * 60 * 60 * 1000);
}

/** The link emailed to the invited person. */
export function buildInvitationLink(token: string) {
  const base = (process.env.AUTH_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );

  return `${base}/admin/invite/${token}`;
}
