import { Suspense, type ReactNode } from "react";
import { AdminGate } from "@/components/admin/admin-gate";
import { AdminHeaderUser } from "@/components/admin/admin-header-user";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { AdminNav } from "@/components/admin/admin-nav";
import { NotificationBell } from "@/components/admin/notification-bell";
import { LogoutButton } from "@/components/admin/logout-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";

export default function AdminPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden border-r bg-card lg:block">
        <div className="sticky top-0 flex h-screen flex-col gap-6 p-4">
          <p className="px-3 pt-2 text-lg font-semibold">Resource Directory</p>
          {/* usePathname() needs a boundary on dynamic routes. */}
          <Suspense fallback={<Skeleton className="h-40 w-full" />}>
            <AdminNav />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-10 flex min-h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6">
          <Suspense fallback={<Skeleton className="size-11" />}>
            <AdminMobileNav />
          </Suspense>
          <p className="truncate text-sm font-semibold lg:hidden">
            Admin portal
          </p>
          <div className="ml-auto flex items-center gap-3">
            <Suspense
              fallback={<Skeleton className="hidden h-9 w-28 sm:block" />}
            >
              <AdminHeaderUser />
            </Suspense>
            <Suspense fallback={<Skeleton className="size-11" />}>
              <NotificationBell />
            </Suspense>
            <LogoutButton />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 lg:p-8">
          {/* Server-side authorisation for every page inside the portal. */}
          <Suspense
            fallback={
              <div className="space-y-4" aria-busy="true">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-32 w-full" />
              </div>
            }
          >
            <AdminGate>{children}</AdminGate>
          </Suspense>
        </main>
        <Toaster position="top-center" />
      </div>
    </div>
  );
}
