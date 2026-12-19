import { compare } from "bcryptjs";
import Credentials from "next-auth/providers/credentials";
import NextAuth from "next-auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { AdminRole } from "@/generated/prisma/enums";

const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
});
function isAdminRole(value: unknown): value is AdminRole {
  return value === "OWNER" || value === "ADMIN" || value === "EDITOR";
}

export const { auth, handlers, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/admin/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        // bcrypt only uses the first 72 bytes; reject longer passwords.
        if (Buffer.byteLength(password, "utf8") > 72) return null;

        const admin = await prisma.admin.findUnique({
          where: { email: email.toLowerCase() },
          select: {
            id: true,
            email: true,
            name: true,
            passwordHash: true,
            role: true,
            status: true,
          },
        });

        if (!admin || admin.status !== "ACTIVE") return null;
        if (!(await compare(password, admin.passwordHash))) return null;

        return {
          id: String(admin.id),
          email: admin.email,
          name: admin.name,
          role: admin.role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) {
        token.adminId = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (
        session.user &&
        typeof token.adminId === "string" &&
        isAdminRole(token.role)
      ) {
        session.user.id = token.adminId;
        session.user.role = token.role;
      }
      return session;
    },
  },
});
