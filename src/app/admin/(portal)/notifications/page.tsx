import { AdminPage } from "@/components/admin/admin-page";
import { NotificationList } from "@/components/admin/notification-list";
import { listNotifications } from "@/features/notification/notification-queries";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata = { title: "Notifications" };

export default function AdminNotificationsPage() {
  return (
    <AdminPage>
      <NotificationsContent />
    </AdminPage>
  );
}

async function NotificationsContent() {
  const admin = await requireAdmin();
  const notifications = await listNotifications(admin.id);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Notifications</h1>
        <p className="text-muted-foreground">
          Things that happened that you may want to know about.
        </p>
      </div>
      <NotificationList
        notifications={notifications.map((item) => ({
          id: item.id,
          title: item.title,
          body: item.body,
          href: item.href,
          isRead: item.readAt !== null,
          createdAt: item.createdAt.toISOString(),
        }))}
      />
    </section>
  );
}
