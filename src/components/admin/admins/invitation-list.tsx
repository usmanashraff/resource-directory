import { Badge } from "@/components/ui/badge";
import type { OpenInvitation } from "@/features/admin/admin-queries";
import { InvitationRowActions } from "./invitation-row-actions";
import { RoleBadge } from "./role-status-badges";

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function InvitationList({
  invitations,
  now,
}: {
  invitations: OpenInvitation[];
  now: Date;
}) {
  if (invitations.length === 0) return null;

  return (
    <section className="space-y-3" aria-labelledby="invitations-heading">
      <h2 id="invitations-heading" className="text-lg font-semibold">
        Waiting for a reply
      </h2>
      <ul className="space-y-3">
        {invitations.map((invitation) => {
          const isExpired = invitation.expiresAt <= now;

          return (
            <li
              key={invitation.id}
              className="flex flex-col gap-3 rounded-xl border p-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <p className="font-medium break-words">{invitation.email}</p>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <RoleBadge role={invitation.role} />
                  {isExpired ? (
                    <Badge variant="destructive">Expired</Badge>
                  ) : (
                    <span>
                      Expires {dateFormatter.format(invitation.expiresAt)}
                    </span>
                  )}
                  {invitation.invitedBy ? (
                    <span>Invited by {invitation.invitedBy.name}</span>
                  ) : null}
                </div>
              </div>
              <InvitationRowActions
                id={invitation.id}
                email={invitation.email}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
