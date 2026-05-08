import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";

import authConfig from "@/lib/auth.config";
import { prisma } from "@/lib/db";

async function getUserSessionVersion(userId: number): Promise<number> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { sessionVersion: true },
    });
    return user?.sessionVersion ?? 0;
  } catch (error) {
    console.error("[getUserSessionVersion] Error loading user:", error);
    return 0;
  }
}

async function getCurrentAuthUser(userId: number): Promise<{
  name: string;
  email: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  sessionVersion: number;
  pendingApproval: boolean;
  deletedAt: Date | null;
} | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        role: true,
        sessionVersion: true,
        pendingApproval: true,
        deletedAt: true,
      },
    });

    if (!user) return null;

    return {
      name: user.name,
      email: user.email,
      role: user.role as "STUDENT" | "TEACHER" | "ADMIN",
      sessionVersion: user.sessionVersion,
      pendingApproval: user.pendingApproval,
      deletedAt: user.deletedAt,
    };
  } catch (error) {
    console.error("[getCurrentAuthUser] Error loading user:", error);
    return null;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || user.deletedAt) {
          return null;
        }

        // Deny login for teacher accounts awaiting admin approval
        if (user.role === "TEACHER" && user.pendingApproval) {
          return null;
        }

        const passwordValid = await compare(password, user.passwordHash);
        if (!passwordValid) {
          return null;
        }

        const sessionVersion = await getUserSessionVersion(user.id);

        return {
          id: String(user.id),
          name: user.name,
          email: user.email,
          role: user.role,
          sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = user.role;
        token.name = user.name;
        token.email = user.email;
        token.sessionVersion = user.sessionVersion ?? 0;
      }

      if (trigger === "update") {
        const userId = Number(token.sub);

        if (Number.isInteger(userId) && userId > 0) {
          const currentUser = await getCurrentAuthUser(userId);

          if (currentUser && !currentUser.deletedAt) {
            token.name = currentUser.name;
            token.email = currentUser.email;
            token.role = currentUser.role;
            token.sessionVersion = currentUser.sessionVersion;
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role ?? "STUDENT";
        session.user.sessionVersion =
          typeof token.sessionVersion === "number" ? token.sessionVersion : 0;
        if (typeof token.name === "string") {
          session.user.name = token.name;
        }

        if (typeof token.email === "string") {
          session.user.email = token.email;
        }
      }
      return session;
    },
  },
});
