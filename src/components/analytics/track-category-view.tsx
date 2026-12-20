"use client";

import { useEffect } from "react";
import { trackCategoryUse, type TrackedCategory } from "@/lib/analytics-client";

type TrackCategoryViewProps = {
  resourceId: number;
  categories: TrackedCategory[];
};

/**
 * Counts a resource's categories as viewed when its details are opened. Once
 * for each resource in a browser session, so a reload does not count again.
 */
export function TrackCategoryView({
  resourceId,
  categories,
}: TrackCategoryViewProps) {
  useEffect(() => {
    const storageKey = `category-view:${resourceId}`;

    try {
      if (window.sessionStorage.getItem(storageKey)) return;
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Storage can be blocked. Counting twice is better than not counting.
    }

    trackCategoryUse("view", categories);
  }, [resourceId, categories]);

  return null;
}
