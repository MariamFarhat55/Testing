"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";

import { signOut } from "@/lib/auth";
import { requireSession } from "@/lib/auth-guards";
import {
  changeOwnPassword,
  parseDisplayName,
  parsePasswordChangeInput,
  parseStudentGrade,
  updateOwnDisplayName,
  updateOwnStudentGrade,
} from "@/lib/profile-settings";

function parseUserId(input: string): number {
  const value = Number(input);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف المستخدم غير صالح.");
  }
  return value;
}

export async function updateDisplayNameAction(
  formData: FormData,
): Promise<void> {
  const session = await requireSession();
  const userId = parseUserId(session.user.id);

  try {
    const displayName = parseDisplayName(formData.get("displayName"));
    await updateOwnDisplayName(userId, displayName);

    revalidatePath("/profile-settings");
    revalidatePath("/dashboard");
    redirect("/profile-settings?success=name-updated");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error && isKnownProfileSettingsError(error.message)
        ? error.message
        : "تعذر تحديث الاسم حالياً.";
    redirect(`/profile-settings?error=${encodeURIComponent(message)}`);
  }
}

export async function updatePasswordAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const userId = parseUserId(session.user.id);

  try {
    const input = parsePasswordChangeInput(formData);
    await changeOwnPassword(userId, input);

    revalidatePath("/profile-settings");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error && isKnownProfileSettingsError(error.message)
        ? error.message
        : "تعذر تحديث كلمة المرور حالياً.";
    redirect(`/profile-settings?error=${encodeURIComponent(message)}`);
  }

  await signOut({ redirectTo: "/auth/login?reason=password_changed" });
}

export async function updateStudentGradeAction(
  formData: FormData,
): Promise<void> {
  const session = await requireSession();
  const userId = parseUserId(session.user.id);

  try {
    const grade = parseStudentGrade(formData.get("grade"));
    await updateOwnStudentGrade(userId, grade);

    revalidatePath("/profile-settings");
    revalidatePath("/dashboard/student");
    redirect("/profile-settings?success=grade-updated");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error && isKnownProfileSettingsError(error.message)
        ? error.message
        : "تعذر تحديث الصف الدراسي حالياً.";
    redirect(`/profile-settings?error=${encodeURIComponent(message)}`);
  }
}

function isKnownProfileSettingsError(message: string): boolean {
  return [
    "معرّف المستخدم غير صالح.",
    "تعذر العثور على الحساب الحالي.",
    "الاسم يجب أن يكون حرفين على الأقل.",
    "الاسم الجديد مطابق للاسم الحالي.",
    "يرجى إدخال كلمة المرور الحالية.",
    "كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف.",
    "تأكيد كلمة المرور غير مطابق.",
    "كلمة المرور الجديدة يجب أن تختلف عن الحالية.",
    "كلمة المرور الحالية غير صحيحة.",
    "يرجى اختيار الصف الدراسي.",
    "تحديث الصف الدراسي متاح للطلاب فقط.",
    "الصف الدراسي المختار غير متاح.",
    "الصف الدراسي الجديد مطابق للصف الحالي.",
  ].includes(message);
}
