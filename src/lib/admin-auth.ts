import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { AdminRole } from "@/generated/prisma/enums";

export type ActiveAdmin = {
  id: number;
  email: string;
  name: string;
  role: AdminRole;
};

/**
 * Resolves the signed-in admin from the session and re-checks the database,
 * so a disabled or deleted admin loses access immediately even if their JWT
 * is still valid.
 */
export async function getActiveAdmin(): Promise<ActiveAdmin | null> {
  // Auth.js generates random values synchronously inside auth(). With Cache
  // Components, that must happen at request time, never during prerendering.
  await connection();

  const session = await auth();
  const id = Number(session?.user?.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  const admin = await prisma.admin.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
    },
  });

  if (!admin || admin.status !== "ACTIVE") {
    return null;
  }

  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  };
}

/** For pages and layouts: redirects to the login page when not signed in. */
export async function requireAdmin(): Promise<ActiveAdmin> {
  const admin = await getActiveAdmin();

  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}

/** For pages and server actions that only some roles may use. */
export async function requireRole(...roles: AdminRole[]): Promise<ActiveAdmin> {
  const admin = await requireAdmin();

  if (!roles.includes(admin.role)) {
    redirect("/admin");
  }

  return admin;
}

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/**
 * For route handlers and server actions that return data: throws instead of
 * redirecting so callers can answer with a 401/403 JSON response.
 */
export async function assertAdmin(...roles: AdminRole[]): Promise<ActiveAdmin> {
  const admin = await getActiveAdmin();

  if (!admin) {
    throw new UnauthorizedError("Unauthorized");
  }

  if (roles.length > 0 && !roles.includes(admin.role)) {
    throw new UnauthorizedError("Forbidden");
  }

  return admin;
}
