import { headers } from "next/headers";

/** The address the request came from, as reported by the proxy in front. */
export async function getClientIp() {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");

  return forwarded?.split(",")[0]?.trim() || "unknown";
}
