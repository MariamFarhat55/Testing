export type AppRole = "STUDENT" | "TEACHER" | "ADMIN";

export function hasRole(
  currentRole: AppRole | null | undefined,
  allowedRoles: AppRole[],
): boolean {
  if (!currentRole) return false;
  return allowedRoles.includes(currentRole);
}

export function isAdmin(role: AppRole | string | null | undefined): boolean {
  return role === "ADMIN" || role === "ORGANIZER";
}

export function isTeacher(role: AppRole | string | null | undefined): boolean {
  return role === "TEACHER";
}

export function isStudent(role: AppRole | string | null | undefined): boolean {
  return role === "STUDENT";
}

export function getRoleLabel(
  role: AppRole | string | null | undefined,
): string {
  if (isAdmin(role)) return "مدير النظام";
  if (isTeacher(role)) return "المعلم";
  return "الطالب";
}

export function getDashboardDisplayName(
  name: string | null | undefined,
  role: AppRole | string | null | undefined,
): string {
  const trimmedName = typeof name === "string" ? name.trim() : "";

  if (!trimmedName) {
    return getRoleLabel(role);
  }

  if (isAdmin(role) && trimmedName.toLowerCase() === "organizer") {
    return "مدير النظام";
  }

  return trimmedName;
}

export function getDashboardEntryLabel(
  role: AppRole | string | null | undefined,
): string {
  return isStudent(role) ? "صفحتي الشخصية" : "لوحة التحكم";
}
