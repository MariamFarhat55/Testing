"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdminSession } from "@/lib/auth-guards";
import { setReportStatus } from "@/lib/reports";

function parseId(input: FormDataEntryValue | null): number {
  const value = typeof input === "string" ? Number(input) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف البلاغ غير صالح.");
  }
  return value;
}

function parseStatus(
  input: FormDataEntryValue | null,
): "PENDING" | "REVIEWED" | "RESOLVED" {
  const value = typeof input === "string" ? input : "";

  if (value === "REVIEWED") return "REVIEWED";
  if (value === "RESOLVED") return "RESOLVED";
  return "PENDING";
}

export async function updateReportStatusAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdminSession();
  const id = parseId(formData.get("id"));
  const status = parseStatus(formData.get("status"));

  try {
    await setReportStatus(id, status, session.user.role);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر تحديث حالة البلاغ حالياً.";
    redirect(`/dashboard/reports?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/dashboard/reports");
  redirect("/dashboard/reports?success=status");
}
