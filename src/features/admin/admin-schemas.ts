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

/** bcrypt only reads the first 72 bytes, so a longer password is refused. */
const maxPasswordBytes = 72;

export const acceptInvitationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter your name")
      .max(100, "Keep your name under 100 characters"),
    password: z
      .string()
      .min(12, "Use at least 12 characters")
      .refine(
        (value) => new TextEncoder().encode(value).length <= maxPasswordBytes,
        "Use at most 72 bytes (about 72 characters)",
      ),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "The passwords do not match",
    path: ["confirmPassword"],
  });

export type AcceptInvitationInput = z.input<typeof acceptInvitationSchema>;
