"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveAdmin } from "@/lib/admin-auth";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { geocodeAddress } from "@/lib/geocode";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { surveyDefinitionSchema } from "@/features/survey/survey-definition";
import type { StoredAnswers } from "@/features/survey/response-display";
import { buildResourceDraft } from "./resource-data";

const reviewInputSchema = z.object({
  responseId: z.number().int().positive(),
  decision: z.enum(["APPROVE", "REJECT"]),
  note: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters")
    .optional(),
});

const notSignedIn = "Your session has expired. Sign in again.";
const alreadyReviewed = "This response has already been reviewed.";

/**
 * Approves or rejects a pending response. Approving also makes the resource
 * people will see. Both record who decided, and when, and a response that was
 * already reviewed is left alone, so two admins cannot decide it twice.
 */
export async function reviewResponseAction(
  input: unknown,
): Promise<ActionResult<{ status: "APPROVED" | "REJECTED" }>> {
  const admin = await getActiveAdmin();

  if (!admin) return fail(notSignedIn);

  const parsed = reviewInputSchema.safeParse(input);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Check the review details");
  }

  const { responseId, decision } = parsed.data;
  const reviewNote = parsed.data.note || null;
  const review = { reviewedById: admin.id, reviewedAt: new Date(), reviewNote };

  if (decision === "REJECT") {
    const { count } = await prisma.surveyResponse.updateMany({
      where: { id: responseId, status: "PENDING" },
      data: { status: "REJECTED", ...review },
    });

    if (count === 0) return fail(alreadyReviewed);

    revalidatePath("/admin/surveys");
    return ok({ status: "REJECTED" });
  }

  const response = await prisma.surveyResponse.findUnique({
    where: { id: responseId },
    select: {
      status: true,
      answers: true,
      imagePath: true,
      version: { select: { definition: true } },
    },
  });

  if (!response) return fail("This response no longer exists.");

  if (response.status !== "PENDING") return fail(alreadyReviewed);

  const definition = surveyDefinitionSchema.safeParse(
    response.version.definition,
  );

  if (!definition.success) {
    return fail("The survey this response answers can no longer be read.");
  }

  const built = buildResourceDraft(
    definition.data,
    response.answers as StoredAnswers,
    response.imagePath,
  );

  if (!built.ok) return fail(built.error);

  const { draft } = built;
  // Looked up before the transaction so a slow lookup does not hold it open.
  // When it fails the resource is still made, without a position.
  const coordinates = await geocodeAddress(draft.address);

  try {
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.surveyResponse.updateMany({
        where: { id: responseId, status: "PENDING" },
        data: { status: "APPROVED", ...review },
      });

      // Someone else decided in the meantime: undo nothing, make nothing.
      if (count === 0) throw new AlreadyReviewedError();

      const categories = await Promise.all(
        draft.categories.map((name) =>
          tx.category.upsert({
            where: { name },
            create: { name },
            update: {},
            select: { id: true },
          }),
        ),
      );

      await tx.resource.create({
        data: {
          responseId,
          name: draft.name,
          address: draft.address,
          phone: draft.phone,
          website: draft.website,
          imagePath: draft.imagePath,
          latitude: coordinates?.latitude ?? null,
          longitude: coordinates?.longitude ?? null,
          displayData: draft.displayData,
          isActive: true,
          categories: { connect: categories },
        },
      });
    });
  } catch (error) {
    if (error instanceof AlreadyReviewedError) return fail(alreadyReviewed);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return fail(alreadyReviewed);
    }

    throw error;
  }

  revalidatePath("/");
  revalidatePath("/admin/surveys");
  revalidatePath("/admin/resources");
  return ok({ status: "APPROVED" });
}

class AlreadyReviewedError extends Error {}
