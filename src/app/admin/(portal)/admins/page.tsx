import { redirect } from "next/navigation";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminList } from "@/components/admin/admins/admin-list";
import { InvitationList } from "@/components/admin/admins/invitation-list";
import { InviteAdminDialog } from "@/components/admin/admins/invite-admin-dialog";
import { canManageAdmins } from "@/features/admin/admin-permissions";
import {
  listAdmins,
  listOpenInvitations,
} from "@/features/admin/admin-queries";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata = { title: "Admins" };

export default function AdminAdminsPage() {
  return (
    <AdminPage>
      <AdminsContent />
    </AdminPage>
  );
}

async function AdminsContent() {
  const actor = await requireAdmin();

  // Editors do not manage admins.
  if (!canManageAdmins(actor.role)) redirect("/admin");

  const [admins, invitations] = await Promise.all([
    listAdmins(),
    listOpenInvitations(),
  ]);
  const roles =
    actor.role === "OWNER"
      ? (["OWNER", "ADMIN", "EDITOR"] as const)
      : (["ADMIN", "EDITOR"] as const);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Admins</h1>
          <p className="text-muted-foreground">
            People who can sign in to this portal.
          </p>
        </div>
        <InviteAdminDialog roles={[...roles]} />
      </div>

      <AdminList
        admins={admins}
        actorId={actor.id}
        actorRole={actor.role}
        roles={[...roles]}
      />
      <InvitationList invitations={invitations} now={new Date()} />
    </section>
  );
}
