import { DirectorySkeleton } from "@/components/directory/directory-skeleton";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
      <DirectorySkeleton />
    </main>
  );
}
