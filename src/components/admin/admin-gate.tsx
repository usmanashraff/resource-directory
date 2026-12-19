import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin-auth";

/**
 * Verifies the session on the server before rendering any portal content.
 * Wrapped in <Suspense> by the portal layout because it reads cookies.
 */
export async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();

  return children;
}
