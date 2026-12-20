import posthog from "posthog-js";

export type TrackedCategory = { id: number; name: string };
export type CategoryAction = "filter" | "search" | "view";

/**
 * Reports that visitors used a category: to PostHog, and to our own table so
 * the dashboard chart still works if PostHog cannot be reached. It never
 * throws and never waits, so tracking cannot slow or break the page.
 */
export function trackCategoryUse(
  action: CategoryAction,
  categories: TrackedCategory[],
) {
  const sent = categories.slice(0, 5);

  if (sent.length === 0) return;

  try {
    if (posthog.__loaded) {
      for (const category of sent) {
        posthog.capture("category_used", { category: category.name, action });
      }
    }
  } catch {
    // PostHog is optional.
  }

  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        categoryIds: sent.map((category) => category.id),
      }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Nothing to do if the browser refuses the request.
  }
}
