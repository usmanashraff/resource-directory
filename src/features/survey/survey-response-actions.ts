"use server";

import { createHmac } from "node:crypto";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getClientIp } from "@/lib/client-ip";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { checkImageBytes, imageTypes, type ImageKind } from "./image-rules";
import { surveyDefinitionSchema } from "./survey-definition";
import { honeypotName } from "./survey-spam";
import { validateSubmission } from "./survey-validation";

const idSchema = z.coerce.number().int().positive();
const maxAnswersLength = 100_000;
// Five submissions per sender in ten minutes: plenty for a real person.
const submissionLimit = 5;
const submissionWindowMs = 10 * 60 * 1000;

/** A one-way fingerprint of the sender, so the address itself is not stored. */
function hashSender(address: string) {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(address)
    .digest("hex");
}

const notAccepting = "This survey is no longer accepting responses.";

/**
 * Saves a respondent's answers as a pending response. The answers are checked
 * against the version the respondent was shown, not the latest one, so a
 * survey republished mid-way never rejects a valid submission.
 */
export async function submitSurveyAction(
  formData: FormData,
): Promise<ActionResult> {
  // A person never sees the honeypot field, so a value means a bot. Answer
  // as if it worked, so the bot learns nothing, and store nothing.
  const trap = formData.get(honeypotName);

  if (typeof trap === "string" && trap.trim() !== "") return ok(null);

  const sender = hashSender(await getClientIp());
  const limit = rateLimit(
    `survey-submit:${sender}`,
    submissionLimit,
    submissionWindowMs,
  );

  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);

    return fail(
      `Too many submissions. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
    );
  }

  const surveyId = idSchema.safeParse(formData.get("surveyId"));
  const versionId = idSchema.safeParse(formData.get("versionId"));
  const rawAnswers = formData.get("answers");

  if (
    !surveyId.success ||
    !versionId.success ||
    typeof rawAnswers !== "string" ||
    rawAnswers.length > maxAnswersLength
  ) {
    return fail("The submission could not be read. Please try again.");
  }

  let answers: unknown;

  try {
    answers = JSON.parse(rawAnswers);
  } catch {
    return fail("The submission could not be read. Please try again.");
  }

  const version = await prisma.surveyVersion.findFirst({
    where: {
      id: versionId.data,
      surveyId: surveyId.data,
      survey: { status: "PUBLISHED" },
    },
    select: { definition: true },
  });

  const definition = surveyDefinitionSchema.safeParse(version?.definition);

  if (!definition.success) return fail(notAccepting);

  const fields = definition.data.fields;
  const imageField = fields.find((field) => field.type === "IMAGE_UPLOAD");
  const upload = formData.get("image");
  let image: { bytes: Uint8Array; kind: ImageKind } | null = null;
  let imageError: string | null = null;

  if (imageField && upload instanceof File && upload.size > 0) {
    // Look at the real bytes: the name and type a browser reports are not proof.
    const bytes = new Uint8Array(await upload.arrayBuffer());
    const checked = checkImageBytes(bytes);

    if (checked.ok) {
      image = { bytes, kind: checked.kind };
    } else {
      imageError = checked.error;
    }
  }

  // Whether an image counts as given is decided here, never by the sender.
  const submitted =
    typeof answers === "object" && answers !== null && !Array.isArray(answers)
      ? { ...answers }
      : answers;

  if (imageField && typeof submitted === "object" && submitted !== null) {
    const values = submitted as Record<string, unknown>;

    delete values[imageField.key];

    if (image) values[imageField.key] = true;
  }

  const result = validateSubmission(fields, submitted);
  const errors = result.ok ? {} : { ...result.errors };

  if (imageField && imageError) errors[imageField.key] = imageError;

  if (Object.keys(errors).length > 0 || !result.ok) {
    return fail("Please correct the highlighted questions.", errors);
  }

  const imagePath = image
    ? await storage.save(image.bytes, imageTypes[image.kind].extension)
    : null;

  try {
    await prisma.surveyResponse.create({
      data: {
        surveyId: surveyId.data,
        versionId: versionId.data,
        answers: result.answers,
        imagePath,
        senderHash: sender,
      },
    });
  } catch (error) {
    // Do not leave a file behind that no response points to.
    if (imagePath) await storage.remove(imagePath);

    throw error;
  }

  return ok(null);
}
