"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notification/notification-actions";

type NotificationRow = {
  id: number;
  title: string;
  body: string;
  href: string | null;
  isRead: boolean;
  createdAt: string;
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function NotificationList({
  notifications,
}: {
  notifications: NotificationRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const unread = notifications.filter((item) => !item.isRead).length;

  function run(
    action: () => ReturnType<typeof markAllNotificationsReadAction>,
  ) {
    startTransition(async () => {
      const result = await action();

      if (result.ok) router.refresh();
      else toast.error(result.error);
    });
  }

  if (notifications.length === 0) {
    return <p className="text-muted-foreground">You have no notifications.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {unread === 0 ? "All read" : `${unread} unread`}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={isPending || unread === 0}
          onClick={() => run(markAllNotificationsReadAction)}
        >
          <CheckCheck aria-hidden="true" />
          Mark all as read
        </Button>
      </div>

      <ul className="space-y-3">
        {notifications.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {item.title}
                {item.isRead ? null : <Badge>New</Badge>}
              </p>
              <p className="text-sm break-words text-muted-foreground">
                {item.body}
              </p>
              <p className="text-xs text-muted-foreground">
                {dateFormatter.format(new Date(item.createdAt))}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {item.href ? (
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={item.href} />}
                >
                  View
                </Button>
              ) : null}
              {item.isRead ? null : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => run(() => markNotificationReadAction(item.id))}
                >
                  Mark as read
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
