import nodemailer from "nodemailer";

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type MailResult = { ok: true } | { ok: false; error: string };

/** Whether the server has what it needs to send email. */
export function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

/**
 * Sends one email through the SMTP server named in the environment. It never
 * throws: a missing setting or a refused connection comes back as a result,
 * so the action that asked can carry on and tell the admin what happened.
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  if (!isMailConfigured()) {
    return { ok: false, error: "Email is not set up on this server." };
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;

  try {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      // Port 465 starts encrypted. Other ports upgrade with STARTTLS when the
      // server offers it.
      secure: port === 465,
      auth: user ? { user, pass: process.env.SMTP_PASS ?? "" } : undefined,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
    });

    await transport.sendMail({
      from: process.env.SMTP_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });

    return { ok: true };
  } catch {
    // The reason can name internal hosts, so it is not passed on.
    return { ok: false, error: "The email could not be sent." };
  }
}
