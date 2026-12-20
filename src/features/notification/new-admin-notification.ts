import type { Prisma } from "@/generated/prisma/client";
import { escapeHtml } from "@/lib/html";
import type { MailMessage } from "@/lib/mailer";

const roleNames = { OWNER: "an owner", ADMIN: "an admin", EDITOR: "an editor" };

export type NewAdmin = {
  name: string;
  email: string;
  role: keyof typeof roleNames;
};

export type Recipient = { id: number; email: string };

function describe(newAdmin: NewAdmin) {
  return `${newAdmin.name} (${newAdmin.email}) accepted their invitation and joined as ${roleNames[newAdmin.role]}.`;
}

/**
 * Tells every other active admin about a new one. It runs inside the
 * transaction that creates the admin, so either both happen or neither.
 */
export async function createNewAdminNotifications(
  tx: Prisma.TransactionClient,
  newAdminId: number,
  newAdmin: NewAdmin,
): Promise<Recipient[]> {
  const recipients = await tx.admin.findMany({
    where: { status: "ACTIVE", id: { not: newAdminId } },
    select: { id: true, email: true },
  });

  await tx.notification.createMany({
    data: recipients.map((recipient) => ({
      adminId: recipient.id,
      title: "A new admin joined",
      body: describe(newAdmin),
      href: "/admin/admins",
    })),
  });

  return recipients;
}

/** The email version, for the admins who are not looking at the portal. */
export function buildNewAdminEmail(
  to: string,
  newAdmin: NewAdmin,
): MailMessage {
  const text = describe(newAdmin);

  return {
    to,
    subject: "A new admin joined the Resource Directory",
    text: `${text}\n\nYou can see everyone in the Admins section of the portal.`,
    html: `<p>${escapeHtml(text)}</p><p>You can see everyone in the Admins section of the portal.</p>`,
  };
}
