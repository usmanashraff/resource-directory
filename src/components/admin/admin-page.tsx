import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Wraps the async content of an admin page in its own <Suspense> boundary.
 *
 * The boundary must live inside the page, not in the shared layout: on a
 * client navigation between admin pages the layout stays mounted, so only a
 * boundary rendered by the page itself can show a fallback (Cache Components
 * "instant navigation" rule).
 */
export function AdminPage({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-busy="true" aria-live="polite">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <span className="sr-only">Loading</span>
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
