import type { AdminRole } from "@/generated/prisma/enums";

/** Owners and admins manage admins. Editors do not. */
export function canManageAdmins(role: AdminRole) {
  return role === "OWNER" || role === "ADMIN";
}

/**
 * Whether an admin may invite someone to a role, give it, or change someone
 * who has it. Only an owner may deal in the owner role, so an admin cannot
 * make themselves, or anyone else, an owner.
 */
export function canAssignRole(actor: AdminRole, target: AdminRole) {
  if (!canManageAdmins(actor)) return false;

  return target !== "OWNER" || actor === "OWNER";
}
