import { escapeHtml } from "@/lib/html";
import type { MailMessage } from "@/lib/mailer";

const roleNames = { OWNER: "an owner", ADMIN: "an admin", EDITOR: "an editor" };

type InvitationEmailInput = {
  to: string;
  link: string;
  role: keyof typeof roleNames;
  inviterName: string;
  hoursValid: number;
};

/** The email that carries an invitation link. */
export function buildInvitationEmail({
  to,
  link,
  role,
  inviterName,
  hoursValid,
}: InvitationEmailInput): MailMessage {
  const intro = `${inviterName} invited you to join the Resource Directory as ${roleNames[role]}.`;
  const expiry = `The link works once and expires in ${hoursValid} hours.`;

  return {
    to,
    subject: "You are invited to the Resource Directory",
    text: `${intro}\n\nSet your name and password here:\n${link}\n\n${expiry}\nIf you were not expecting this, you can ignore this email.`,
    html: `<p>${escapeHtml(intro)}</p>
<p><a href="${escapeHtml(link)}">Set your name and password</a></p>
<p>${escapeHtml(expiry)}<br>If you were not expecting this, you can ignore this email.</p>`,
  };
}
