import { compare, hash } from "bcryptjs";

import { hasBookGrade } from "@/lib/book-taxonomy";
import { prisma } from "@/lib/db";

type AppRole = "STUDENT" | "TEACHER" | "ADMIN";

type PasswordChangeInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

function normalizeText(input: FormDataEntryValue | null): string {
  return typeof input === "string" ? input.trim() : "";
}

async function requireActiveUser(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      grade: true,
      passwordHash: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt) {
    throw new Error("تعذر العثور على الحساب الحالي.");
  }

  return user;
}

export async function getProfileSettingsData(userId: number): Promise<{
  name: string;
  email: string;
  role: AppRole;
  grade: string | null;
}> {
  const user = await requireActiveUser(userId);

  return {
    name: user.name,
    email: user.email,
    role: user.role,
    grade: user.grade,
  };
}

export function parseDisplayName(input: FormDataEntryValue | null): string {
  const name = normalizeText(input);

  if (name.length < 2) {
    throw new Error("الاسم يجب أن يكون حرفين على الأقل.");
  }

  return name;
}

export function parseStudentGrade(input: FormDataEntryValue | null): string {
  const grade = normalizeText(input);

  if (!grade) {
    throw new Error("يرجى اختيار الصف الدراسي.");
  }

  return grade;
}

export function parsePasswordChangeInput(
  formData: FormData,
): PasswordChangeInput {
  const currentPassword = normalizeText(formData.get("currentPassword"));
  const newPassword = normalizeText(formData.get("newPassword"));
  const confirmPassword = normalizeText(formData.get("confirmPassword"));

  if (!currentPassword) {
    throw new Error("يرجى إدخال كلمة المرور الحالية.");
  }

  if (newPassword.length < 6) {
    throw new Error("كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف.");
  }

  if (newPassword !== confirmPassword) {
    throw new Error("تأكيد كلمة المرور غير مطابق.");
  }

  if (currentPassword === newPassword) {
    throw new Error("كلمة المرور الجديدة يجب أن تختلف عن الحالية.");
  }

  return {
    currentPassword,
    newPassword,
    confirmPassword,
  };
}

export async function updateOwnDisplayName(
  userId: number,
  nextName: string,
): Promise<{ name: string; email: string }> {
  const user = await requireActiveUser(userId);

  if (user.name === nextName) {
    throw new Error("الاسم الجديد مطابق للاسم الحالي.");
  }

  return prisma.user.update({
    where: { id: user.id },
    data: { name: nextName },
    select: {
      name: true,
      email: true,
    },
  });
}

export async function updateOwnStudentGrade(
  userId: number,
  nextGrade: string,
): Promise<{ grade: string | null }> {
  const user = await requireActiveUser(userId);

  if (user.role !== "STUDENT") {
    throw new Error("تحديث الصف الدراسي متاح للطلاب فقط.");
  }

  const gradeExists = await hasBookGrade(nextGrade);

  if (!gradeExists) {
    throw new Error("الصف الدراسي المختار غير متاح.");
  }

  if (user.grade === nextGrade) {
    throw new Error("الصف الدراسي الجديد مطابق للصف الحالي.");
  }

  return prisma.user.update({
    where: { id: user.id },
    data: { grade: nextGrade },
    select: {
      grade: true,
    },
  });
}

export async function changeOwnPassword(
  userId: number,
  input: PasswordChangeInput,
): Promise<void> {
  const user = await requireActiveUser(userId);
  const passwordValid = await compare(input.currentPassword, user.passwordHash);

  if (!passwordValid) {
    throw new Error("كلمة المرور الحالية غير صحيحة.");
  }

  const passwordHash = await hash(input.newPassword, 12);

  await prisma.$executeRaw`
    UPDATE User
    SET passwordHash = ${passwordHash},
        sessionVersion = sessionVersion + 1
    WHERE id = ${user.id}
  `;
}
