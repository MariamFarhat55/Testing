import type { Session } from "next-auth";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

import { ensureRole } from "@/lib/route-guards";

function parseUserId(input: string | undefined): number | null {
  const value = Number(input);
  return Number.isInteger(value) && value > 0 ? value : null;
}

async function validateSession(
  session: Session | null,
): Promise<Session | null> {
  if (!session?.user) {
    return null;
  }

  const userId = parseUserId(session.user.id);
  if (!userId) {
    return null;
  }

  try {
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { deletedAt: true, sessionVersion: true },
    });

    if (!currentUser || currentUser.deletedAt) {
      return null;
    }

    const tokenVersion =
      typeof session.user.sessionVersion === "number"
        ? session.user.sessionVersion
        : -1;

    if (tokenVersion !== currentUser.sessionVersion) {
      return null;
    }

    return session;
  } catch (error) {
    console.error("[validateSession] DB connection or query failed:", error);
    return null;
  }
}

export async function getOptionalSession() {
  try {
    const session = (await auth()) as Session | null;
    return await validateSession(session);
  } catch {
    return null;
  }
}

export async function requireSession() {
  const rawSession = await auth();

  if (!rawSession?.user) {
    redirect("/auth/login");
  }

  const session = await validateSession(rawSession);

  if (!session?.user) {
    redirect("/auth/login?reason=password_changed");
  }

  return session;
}

export async function requireAdminSession() {
  const session = await requireSession();
  ensureRole(session.user.role, ["ADMIN"], "/");

  return session;
}

export async function requireTeacherSession() {
  const session = await requireSession();
  ensureRole(session.user.role, ["TEACHER"], "/dashboard");

  return session;
}

export async function requireTeacherOrAdminSession() {
  const session = await requireSession();
  ensureRole(session.user.role, ["TEACHER", "ADMIN"], "/dashboard");

  return session;
}

export async function requireStudentSession() {
  const session = await requireSession();
  ensureRole(session.user.role, ["STUDENT"], "/dashboard");

  return session;
}
