import type { DateRange } from "./date-range";

export type SessionsResult =
  { available: true; count: number } | { available: false; reason: string };

const requestTimeoutMs = 5000;
// PostHog needs a start. This is before any site could have sent a page view.
const allTimeStart = "2000-01-01 00:00:00";

/**
 * The address of PostHog's API. Visitors' events go to a different host
 * (us.i.posthog.com) than the one that answers questions (us.posthog.com).
 */
function getApiHost() {
  const override = process.env.POSTHOG_API_HOST;

  if (override) return override.replace(/\/+$/, "");

  const ingest = process.env.NEXT_PUBLIC_POSTHOG_HOST;

  if (!ingest) return "https://us.posthog.com";

  return ingest.replace(/\/+$/, "").replace(".i.posthog.com", ".posthog.com");
}

/** HogQL wants "YYYY-MM-DD HH:MM:SS". The value is made here, never typed in. */
function toHogDate(date: Date) {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

/**
 * Website sessions in the period, asked of PostHog's Query API from the
 * server so the personal API key never reaches a browser. It never throws:
 * if PostHog cannot be reached the card says so and the rest of the
 * dashboard still works.
 */
export async function getWebsiteSessions(
  range: DateRange,
): Promise<SessionsResult> {
  const projectId = process.env.POSTHOG_PROJECT_ID;
  const apiKey = process.env.POSTHOG_PERSONAL_API_KEY;

  if (!projectId || !apiKey) {
    return { available: false, reason: "PostHog is not set up." };
  }

  const start = range.start ? toHogDate(range.start) : allTimeStart;
  const endClause = range.end
    ? `AND timestamp < toDateTime('${toHogDate(range.end)}', 'UTC')`
    : "";
  const query = `SELECT count(DISTINCT $session_id) FROM events WHERE event = '$pageview' AND timestamp >= toDateTime('${start}', 'UTC') ${endClause}`;

  try {
    const response = await fetch(
      `${getApiHost()}/api/projects/${encodeURIComponent(projectId)}/query/`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: { kind: "HogQLQuery", query } }),
        signal: AbortSignal.timeout(requestTimeoutMs),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return { available: false, reason: "PostHog did not answer." };
    }

    const data: unknown = await response.json();
    const count = (data as { results?: unknown[][] }).results?.[0]?.[0];

    if (typeof count !== "number") {
      return { available: false, reason: "PostHog sent an unexpected answer." };
    }

    return { available: true, count };
  } catch {
    return { available: false, reason: "PostHog could not be reached." };
  }
}
