import { redirect } from "next/navigation";

import { isAdmin, isStudent, isTeacher, type AppRole } from "@/lib/permissions";

type RoleLike = AppRole | "ORGANIZER" | string;

function hasRole(
  role: RoleLike | null | undefined,
  allowed: AppRole[],
): boolean {
  if (!role) return false;

  return allowed.some((allowedRole) => {
    if (allowedRole === "ADMIN") return isAdmin(role);
    if (allowedRole === "TEACHER") return isTeacher(role);
    return isStudent(role);
  });
}

export function ensureRole(
  role: RoleLike | null | undefined,
  allowed: AppRole[],
  redirectTo: string,
): void {
  if (!hasRole(role, allowed)) {
    redirect(redirectTo);
  }
}

export function redirectIfRole(
  role: RoleLike | null | undefined,
  blocked: AppRole[],
  redirectTo: string,
): void {
  if (hasRole(role, blocked)) {
    redirect(redirectTo);
  }
}
