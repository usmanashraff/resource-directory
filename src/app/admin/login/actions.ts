"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";

export type LoginState = { error: string | null };

const windowMs = 15 * 60 * 1000;
const maxAttemptsPerEmail = 5;
const maxAttemptsPerIp = 20;

function getSafeRedirect(value: FormDataEntryValue | null) {
  // Only allow same-site admin paths to prevent open redirects.
  if (
    typeof value === "string" &&
    value.startsWith("/admin") &&
    !value.startsWith("//") &&
    !value.includes("\\")
  ) {
    return value;
  }

  return "/admin";
}

async function getClientIp() {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");

  return forwarded?.split(",")[0]?.trim() || "unknown";
}

export async function loginAction(
  _previousState: LoginState | undefined,
  formData: FormData,
): Promise<LoginState | undefined> {
  const rawEmail = formData.get("email");
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const emailKey = `login:email:${email}`;

  const ipLimit = rateLimit(
    `login:ip:${await getClientIp()}`,
    maxAttemptsPerIp,
    windowMs,
  );
  const emailLimit = rateLimit(emailKey, maxAttemptsPerEmail, windowMs);

  if (!ipLimit.allowed || !emailLimit.allowed) {
    const retryMinutes = Math.ceil(
      Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds) / 60,
    );
    return {
      error: `Too many sign-in attempts. Try again in ${retryMinutes} minute${retryMinutes === 1 ? "" : "s"}.`,
    };
  }

  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: getSafeRedirect(formData.get("callbackUrl")),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email or password is incorrect." };
    }

    // A successful sign-in throws a redirect; reset the counter for this email.
    clearRateLimit(emailKey);
    throw error;
  }
}
