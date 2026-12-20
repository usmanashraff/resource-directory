"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

/**
 * Starts PostHog on the public site: page views and sessions, and nothing
 * else. Clicks and recordings are off, and visitors who send "Do Not Track"
 * are left alone. Without a key it does nothing.
 */
export function PostHogProvider() {
  useEffect(() => {
    if (!key || posthog.__loaded) return;

    posthog.init(key, {
      api_host: host || "https://us.i.posthog.com",
      capture_pageview: "history_change",
      autocapture: false,
      disable_session_recording: true,
      person_profiles: "identified_only",
      respect_dnt: true,
    });
  }, []);

  return null;
}
