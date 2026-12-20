import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder shown while the directory is loading. */
export function DirectorySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading resources">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-11 w-full sm:max-w-sm" />
        <Skeleton className="h-11 w-full sm:w-44" />
        <Skeleton className="h-11 w-full sm:w-44" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-96 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
