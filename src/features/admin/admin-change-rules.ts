import type { AdminRole, AdminStatus } from "@/generated/prisma/enums";
import { canAssignRole, canManageAdmins } from "./admin-permissions";

type Person = { id: number; role: AdminRole; status: AdminStatus };

export type AdminChange =
  { kind: "delete" } | { kind: "update"; role: AdminRole; status: AdminStatus };

type Counts = { activeAdmins: number; activeOwners: number };

/**
 * Says why a change to an admin must be refused, or null when it is fine.
 * It is checked on the server against the numbers read in the same
 * transaction, so the screen's buttons are only a convenience.
 */
export function getAdminChangeProblem(
  actor: Person,
  target: Person,
  change: AdminChange,
  counts: Counts,
): string | null {
  if (!canManageAdmins(actor.role)) {
    return "You do not have permission to manage admins.";
  }

  // Only an owner may touch an owner, or make one.
  if (!canAssignRole(actor.role, target.role)) {
    return "Only an owner can change an owner.";
  }

  const isSelf = actor.id === target.id;

  if (change.kind === "delete") {
    if (isSelf) return "You cannot delete your own account.";
  } else {
    if (!canAssignRole(actor.role, change.role)) {
      return "Only an owner can make someone an owner.";
    }
    if (isSelf && change.role !== target.role) {
      return "You cannot change your own role.";
    }
    if (isSelf && change.status !== "ACTIVE") {
      return "You cannot disable your own account.";
    }
  }

  const staysActive = change.kind === "update" && change.status === "ACTIVE";
  const staysOwner = change.kind === "update" && change.role === "OWNER";
  const wasActive = target.status === "ACTIVE";

  if (wasActive && !staysActive && counts.activeAdmins <= 1) {
    return "This is the last active admin. There must always be one.";
  }

  if (
    wasActive &&
    target.role === "OWNER" &&
    !(staysActive && staysOwner) &&
    counts.activeOwners <= 1
  ) {
    return "This is the last active owner. There must always be one.";
  }

  return null;
}
