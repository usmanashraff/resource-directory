import { hash } from "bcryptjs";
import { z } from "zod";
import { prisma } from "../src/lib/prisma";
import { seedSampleResources } from "./seed-resources";
import { seedDefaultSurvey } from "./seed-survey";

const seedAdminSchema = z.object({
  SEED_ADMIN_EMAIL: z.string().trim().email().max(254),
  SEED_ADMIN_NAME: z.string().trim().min(1).max(100),
  SEED_ADMIN_PASSWORD: z.string().min(12).max(256),
});

async function main() {
  const parsed = seedAdminSchema.safeParse(process.env);

  if (!parsed.success) {
    throw new Error(
      "Set valid SEED_ADMIN_EMAIL, SEED_ADMIN_NAME, and SEED_ADMIN_PASSWORD before seeding.",
    );
  }

  const email = parsed.data.SEED_ADMIN_EMAIL.toLowerCase();
  const name = parsed.data.SEED_ADMIN_NAME;
  const password = parsed.data.SEED_ADMIN_PASSWORD;

  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("SEED_ADMIN_PASSWORD must not exceed 72 UTF-8 bytes.");
  }

  const passwordHash = await hash(password, 12);

  await prisma.admin.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name,
      passwordHash,
      role: "OWNER",
      status: "ACTIVE",
    },
  });

  console.info("Initial admin seed completed.");

  await seedDefaultSurvey(prisma);
  await seedSampleResources(prisma);
}

main()
  .catch((error: unknown) => {
    console.error("Initial admin seed failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
