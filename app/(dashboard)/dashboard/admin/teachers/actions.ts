"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdminSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";

function parseId(input: FormDataEntryValue | null): number {
  const value = typeof input === "string" ? Number(input) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف المستخدم غير صالح.");
  }
  return value;
}

export async function approveTeacherAction(
  formData: FormData,
): Promise<void> {
  await requireAdminSession();
  const id = parseId(formData.get("userId"));

  try {
    await prisma.user.update({
      where: { id },
      data: { pendingApproval: false },
    });
  } catch {
    redirect(
      "/dashboard/admin/teachers?error=" +
        encodeURIComponent("تعذر قبول طلب المعلم."),
    );
  }

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/admin/teachers?success=approved");
}

export async function rejectTeacherAction(
  formData: FormData,
): Promise<void> {
  await requireAdminSession();
  const id = parseId(formData.get("userId"));

  try {
    // Soft-delete the user so the email can re-register if needed
    // Also mark them as not pending to be safe
    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), pendingApproval: false },
    });
  } catch {
    redirect(
      "/dashboard/admin/teachers?error=" +
        encodeURIComponent("تعذر رفض طلب المعلم."),
    );
  }

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/admin/teachers?success=rejected");
}
