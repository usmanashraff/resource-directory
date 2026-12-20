import { z } from "zod";

export const adminRoleSchema = z.enum(["OWNER", "ADMIN", "EDITOR"]);

export const inviteInputSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter an email address")
    .max(200, "Keep the email under 200 characters")
    .pipe(z.email("Enter a valid email address")),
  role: adminRoleSchema,
});

export type InviteInput = z.input<typeof inviteInputSchema>;
