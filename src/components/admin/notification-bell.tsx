import Link from "next/link";
import { Bell } from "lucide-react";
import { countUnreadNotifications } from "@/features/notification/notification-queries";
import { requireAdmin } from "@/lib/admin-auth";

/** A link to the notifications page that shows how many are unread. */
export async function NotificationBell() {
  const admin = await requireAdmin();
  const unread = await countUnreadNotifications(admin.id);
  const label =
    unread === 0 ? "Notifications" : `Notifications, ${unread} unread`;

  return (
    <Link
      href="/admin/notifications"
      aria-label={label}
      className="relative inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Bell aria-hidden="true" className="size-5" />
      {unread > 0 ? (
        <span
          aria-hidden="true"
          className="absolute top-1 right-1 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-medium text-white"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
