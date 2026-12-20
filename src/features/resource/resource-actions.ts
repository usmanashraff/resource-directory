"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveAdmin } from "@/lib/admin-auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { geocodeAddress } from "@/lib/geocode";
import { prisma } from "@/lib/prisma";
import { resourceInputSchema } from "./resource-schemas";

const idSchema = z.number().int().positive();
const notSignedIn = "Your session has expired. Sign in again.";
const notFound = "This resource no longer exists.";

/** The public list and the admin list both show resources. */
function refreshPages() {
  revalidatePath("/");
  revalidatePath("/admin/resources");
}

export async function updateResourceAction(
  id: unknown,
  input: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const resourceId = idSchema.safeParse(id);

  if (!resourceId.success) return fail(notFound);

  const parsed = resourceInputSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");

      fieldErrors[key] ??= issue.message;
    }

    return fail("Check the highlighted fields", fieldErrors);
  }

  const values = parsed.data;
  const current = await prisma.resource.findUnique({
    where: { id: resourceId.data },
    select: { address: true, latitude: true, longitude: true },
  });

  if (!current) return fail(notFound);

  // A new address with untouched coordinates would leave the pin in the wrong
  // place, so look the address up again. Typed coordinates always win.
  const coordinatesUnchanged =
    values.latitude === current.latitude &&
    values.longitude === current.longitude;
  const addressChanged = values.address !== current.address;
  const found =
    addressChanged && coordinatesUnchanged
      ? await geocodeAddress(values.address)
      : null;
  const latitude =
    addressChanged && coordinatesUnchanged
      ? (found?.latitude ?? null)
      : values.latitude;
  const longitude =
    addressChanged && coordinatesUnchanged
      ? (found?.longitude ?? null)
      : values.longitude;

  const knownCategories = await prisma.category.findMany({
    where: { id: { in: values.categoryIds } },
    select: { id: true },
  });

  if (knownCategories.length !== new Set(values.categoryIds).size) {
    return fail("One of the chosen categories no longer exists.");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const chosen = [...knownCategories];

      if (values.newCategory) {
        chosen.push(
          await tx.category.upsert({
            where: { name: values.newCategory },
            create: { name: values.newCategory },
            update: {},
            select: { id: true },
          }),
        );
      }

      await tx.resource.update({
        where: { id: resourceId.data },
        data: {
          name: values.name,
          address: values.address,
          phone: values.phone,
          website: values.website,
          latitude,
          longitude,
          isActive: values.isActive,
          categories: { set: chosen },
        },
      });
    });
  } catch {
    return fail(notFound);
  }

  refreshPages();
  return ok(null);
}

export async function setResourceActiveAction(
  id: unknown,
  isActive: unknown,
): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const resourceId = idSchema.safeParse(id);
  const active = z.boolean().safeParse(isActive);

  if (!resourceId.success || !active.success) return fail(notFound);

  const { count } = await prisma.resource.updateMany({
    where: { id: resourceId.data },
    data: { isActive: active.data },
  });

  if (count === 0) return fail(notFound);

  refreshPages();
  return ok(null);
}

export async function deleteResourceAction(id: unknown): Promise<ActionResult> {
  if (!(await getActiveAdmin())) return fail(notSignedIn);

  const resourceId = idSchema.safeParse(id);

  if (!resourceId.success) return fail(notFound);

  const { count } = await prisma.resource.deleteMany({
    where: { id: resourceId.data },
  });

  if (count === 0) return fail(notFound);

  refreshPages();
  return ok(null);
}
