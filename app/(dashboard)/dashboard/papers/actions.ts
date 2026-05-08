"use server";

import { r2Delete, r2Put } from "@/lib/r2";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  requireAdminSession,
  requireTeacherOrAdminSession,
} from "@/lib/auth-guards";
import {
  isBlobUrl,
  MAX_PAPER_FILE_SIZE_BYTES,
  sanitizePaperFileBaseName,
} from "@/lib/paper-files";
import { isAdmin } from "@/lib/permissions";
import {
  createPaper,
  parsePaperFormData,
  restoreSoftDeletedPaper,
  setPaperStatus,
  softDeletePaper,
  updatePaper,
} from "@/lib/papers";

function parseId(input: FormDataEntryValue | null): number {
  const value = typeof input === "string" ? Number(input) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف الورقة غير صالح.");
  }
  return value;
}

function parseStatus(input: FormDataEntryValue | null): "DRAFT" | "PUBLISHED" {
  const value = typeof input === "string" ? input : "";
  return value === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
}

function isPaperMissingError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

function redirectToPublicPapersError(message: string): never {
  redirect(`/papers?error=${encodeURIComponent(message)}`);
}

function isPdfMimeType(value: string): boolean {
  return ["application/pdf", "application/x-pdf"].includes(value);
}

function createStoredPdfFileName(title: string): string {
  const safeBaseName = sanitizePaperFileBaseName(title);
  const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${safeBaseName}-${uniquePart}.pdf`;
}

async function saveUploadedPaperPdf(
  file: File,
  title: string,
): Promise<string> {
  if (file.size <= 0) {
    throw new Error("يرجى رفع ملف PDF صالح.");
  }

  if (file.size > MAX_PAPER_FILE_SIZE_BYTES) {
    throw new Error("حجم ملف الورقة كبير جداً. الحد الأقصى 25MB.");
  }

  const lowerCaseName = file.name.toLowerCase();
  if (!isPdfMimeType(file.type) && !lowerCaseName.endsWith(".pdf")) {
    throw new Error("نوع الملف غير مدعوم. يرجى رفع ملف PDF فقط.");
  }

  const fileName = createStoredPdfFileName(title);
  const key = `papers/${fileName}`;

  return r2Put(key, file, "application/pdf");
}

function getOptionalText(input: FormDataEntryValue | null): string {
  return typeof input === "string" ? input.trim() : "";
}

function getUploadedPdf(input: FormDataEntryValue | null): File | null {
  if (!(input instanceof File) || !input.name) {
    return null;
  }

  return input;
}

async function removeStoredPaperPdf(storedPath: string): Promise<void> {
  if (!storedPath) return;

  if (isBlobUrl(storedPath)) {
    try {
      await r2Delete(storedPath);
    } catch {
      // Ignore cleanup failures.
    }
    return;
  }

  // Legacy local path — no-op on Vercel
}

export async function createPaperAction(formData: FormData): Promise<void> {
  const session = await requireTeacherOrAdminSession();
  const canPublish = isAdmin(session.user.role);

  let storedPath = "";

  try {
    const title = getOptionalText(formData.get("title"));
    const file = getUploadedPdf(formData.get("pdfFile"));

    if (!file) {
      throw new Error("يرجى رفع ملف PDF قبل حفظ الورقة.");
    }

    storedPath = await saveUploadedPaperPdf(file, title || "paper");
    formData.set("fileUrl", storedPath);
    if (!canPublish) {
      formData.set("status", "DRAFT");
    }

    const input = parsePaperFormData(formData);
    
    if (input.classId) {
      const { prisma } = await import("@/lib/db");
      const cls = await prisma.class.findUnique({ where: { id: input.classId }, select: { name: true } });
      if (cls) {
        input.stage = cls.name;
        input.grade = cls.name;
      }
    }

    await createPaper(input);
  } catch (error) {
    if (storedPath) {
      await removeStoredPaperPdf(storedPath);
    }

    const message =
      error instanceof Error ? error.message : "تعذر حفظ الورقة حالياً.";
    redirect(`/dashboard/papers/new?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/papers");
  revalidatePath("/dashboard/papers");
  redirect("/dashboard/papers?success=created");
}

export async function updatePaperAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  let id: number;
  try {
    let rawId = formData.get("id");
    if (typeof rawId === "string" && rawId.startsWith("local-")) {
      rawId = rawId.replace("local-", "");
    }
    id = parseId(rawId);
  } catch {
    redirectToPublicPapersError("معرّف الورقة غير صالح.");
  }

  let uploadedPath = "";

  try {
    const title = getOptionalText(formData.get("title"));
    const existingFilePath = getOptionalText(formData.get("existingFileUrl"));
    const uploadedPdf = getUploadedPdf(formData.get("pdfFile"));

    let nextFilePath = existingFilePath;
    if (uploadedPdf) {
      uploadedPath = await saveUploadedPaperPdf(uploadedPdf, title || "paper");
      nextFilePath = uploadedPath;
    }

    if (!nextFilePath) {
      throw new Error("يرجى رفع ملف PDF صالح للورقة.");
    }

    formData.set("fileUrl", nextFilePath);
    const input = parsePaperFormData(formData);
    
    if (input.classId) {
      const { prisma } = await import("@/lib/db");
      const cls = await prisma.class.findUnique({ where: { id: input.classId }, select: { name: true } });
      if (cls) {
        input.stage = cls.name;
        input.grade = cls.name;
      }
    }

    await updatePaper(id, input);

    if (uploadedPdf && existingFilePath && existingFilePath !== nextFilePath) {
      await removeStoredPaperPdf(existingFilePath);
    }
  } catch (error) {
    if (uploadedPath) {
      await removeStoredPaperPdf(uploadedPath);
    }

    if (isPaperMissingError(error)) {
      redirectToPublicPapersError("الورقة غير موجودة أو تم حذفها.");
    }

    const message =
      error instanceof Error ? error.message : "تعذر تحديث الورقة حالياً.";
    redirect(
      `/dashboard/papers/${id}/edit?error=${encodeURIComponent(message)}`,
    );
  }

  revalidatePath("/papers");
  revalidatePath(`/papers/${id}`);
  revalidatePath("/dashboard/papers");
  redirect("/dashboard/papers?success=updated");
}

export async function togglePaperStatusAction(
  formData: FormData,
): Promise<void> {
  await requireAdminSession();

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirectToPublicPapersError("معرّف الورقة غير صالح.");
  }

  const status = parseStatus(formData.get("status"));

  try {
    await setPaperStatus(id, status);
  } catch (error) {
    if (isPaperMissingError(error)) {
      redirectToPublicPapersError("الورقة غير موجودة أو تم حذفها.");
    }

    const message =
      error instanceof Error ? error.message : "تعذر تحديث حالة الورقة.";
    redirect(`/dashboard/papers?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/papers");
  revalidatePath("/dashboard/papers");
  redirect("/dashboard/papers?success=status");
}

export async function deletePaperAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirectToPublicPapersError("معرّف الورقة غير صالح.");
  }

  try {
    await softDeletePaper(id);
  } catch (error) {
    if (isPaperMissingError(error)) {
      redirectToPublicPapersError("الورقة غير موجودة أو تم حذفها.");
    }

    const message = error instanceof Error ? error.message : "تعذر حذف الورقة.";
    redirect(`/dashboard/papers?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/papers");
  revalidatePath("/dashboard/papers");
  revalidatePath("/dashboard/papers/archive");
  redirect("/dashboard/papers?success=deleted");
}

export async function restorePaperAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirectToPublicPapersError("معرّف الورقة غير صالح.");
  }

  try {
    await restoreSoftDeletedPaper(id);
  } catch (error) {
    if (isPaperMissingError(error)) {
      redirectToPublicPapersError("الورقة غير موجودة أو تم حذفها.");
    }

    const message =
      error instanceof Error ? error.message : "تعذر استعادة الورقة حالياً.";
    redirect(`/dashboard/papers/archive?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/papers");
  revalidatePath("/dashboard/papers");
  revalidatePath("/dashboard/papers/archive");
  redirect("/dashboard/papers/archive?success=restored");
}
