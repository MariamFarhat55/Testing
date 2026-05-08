"use server";

import { r2Delete, r2Put } from "@/lib/r2";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { redirect } from "next/navigation";

import {
  createBook,
  enforceBookActionRateLimit,
  logBookAdminAction,
  hardDeleteBook,
  parseBookFormData,
  restoreSoftDeletedBook,
  setBookStatus,
  softDeleteBook,
  updateBook,
} from "@/lib/books";
import {
  MAX_BOOK_FILE_SIZE_BYTES,
  isBlobUrl,
  sanitizeBookFileBaseName,
} from "@/lib/book-files";
import {
  requireAdminSession,
  requireTeacherOrAdminSession,
} from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";
import {
  createBookGrade,
  createBookSemester,
  createBookStage,
  createBookSubject,
  deleteBookGrade,
  deleteBookSemester,
  deleteBookStage,
  deleteBookSubject,
} from "@/lib/book-taxonomy";

function parseId(input: FormDataEntryValue | null): number {
  const value = typeof input === "string" ? Number(input) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف الكتاب غير صالح.");
  }
  return value;
}

function parseStatus(input: FormDataEntryValue | null): "DRAFT" | "PUBLISHED" {
  const value = typeof input === "string" ? input : "";
  return value === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
}

function parseUserId(input: string): number {
  const value = Number(input);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف المستخدم غير صالح.");
  }
  return value;
}

function isBookMissingError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

function redirectToPublicBooksError(message: string): never {
  redirect(`/books?error=${encodeURIComponent(message)}`);
}

function isPdfMimeType(value: string): boolean {
  return ["application/pdf", "application/x-pdf"].includes(value);
}

function createStoredPdfFileName(title: string): string {
  const safeBaseName = sanitizeBookFileBaseName(title);
  const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${safeBaseName}-${uniquePart}.pdf`;
}

async function saveUploadedBookPdf(file: File, title: string): Promise<string> {
  if (file.size <= 0) {
    throw new Error("يرجى رفع ملف PDF صالح.");
  }

  if (file.size > MAX_BOOK_FILE_SIZE_BYTES) {
    throw new Error("حجم ملف الكتاب كبير جداً. الحد الأقصى 25MB.");
  }

  const lowerCaseName = file.name.toLowerCase();
  if (!isPdfMimeType(file.type) && !lowerCaseName.endsWith(".pdf")) {
    throw new Error("نوع الملف غير مدعوم. يرجى رفع ملف PDF فقط.");
  }

  const fileName = createStoredPdfFileName(title);
  const key = `books/${fileName}`;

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

async function removeStoredBookPdf(storedPath: string): Promise<void> {
  if (!storedPath) return;

  // Cloudflare R2 or Vercel Blob URL
  if (isBlobUrl(storedPath)) {
    try {
      await r2Delete(storedPath);
    } catch {
      // Ignore cleanup failures.
    }
    return;
  }

  // Legacy local path — no-op on Vercel (no persistent fs), safe to skip
}

export async function createBookAction(formData: FormData): Promise<void> {
  const session = await requireTeacherOrAdminSession();
  const canPublish = isAdmin(session.user.role);

  let storedPath = "";

  try {
    const title = getOptionalText(formData.get("title"));
    const file = getUploadedPdf(formData.get("pdfFile"));

    if (!file) {
      throw new Error("يرجى رفع ملف PDF قبل حفظ الكتاب.");
    }

    storedPath = await saveUploadedBookPdf(file, title || "book");
    formData.set("fileUrl", storedPath);
    if (!canPublish) {
      formData.set("status", "DRAFT");
    }

    const input = parseBookFormData(formData);
    await createBook(input);
  } catch (error) {
    if (storedPath) {
      await removeStoredBookPdf(storedPath);
    }

    const message =
      error instanceof Error ? error.message : "تعذر حفظ الكتاب حالياً.";
    redirect(`/dashboard/books/new?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/books");
  revalidatePath("/dashboard/books");
  redirect("/dashboard/books?success=created");
}

export async function updateBookAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirectToPublicBooksError("معرّف الكتاب غير صالح.");
  }

  let uploadedPath = "";

  try {
    const title = getOptionalText(formData.get("title"));
    const existingFilePath = getOptionalText(formData.get("existingFileUrl"));
    const uploadedPdf = getUploadedPdf(formData.get("pdfFile"));

    let nextFilePath = existingFilePath;
    if (uploadedPdf) {
      uploadedPath = await saveUploadedBookPdf(uploadedPdf, title || "book");
      nextFilePath = uploadedPath;
    }

    if (!nextFilePath) {
      throw new Error("يرجى رفع ملف PDF صالح للكتاب.");
    }

    formData.set("fileUrl", nextFilePath);
    const input = parseBookFormData(formData);

    await updateBook(id, input);

    if (uploadedPdf && existingFilePath && existingFilePath !== nextFilePath) {
      await removeStoredBookPdf(existingFilePath);
    }
  } catch (error) {
    if (uploadedPath) {
      await removeStoredBookPdf(uploadedPath);
    }

    if (isBookMissingError(error)) {
      redirectToPublicBooksError("الكتاب غير موجود أو تم حذفه.");
    }

    const message =
      error instanceof Error ? error.message : "تعذر تحديث الكتاب حالياً.";
    redirect(
      `/dashboard/books/${id}/edit?error=${encodeURIComponent(message)}`,
    );
  }

  revalidatePath("/books");
  revalidatePath(`/books/${id}`);
  revalidatePath("/dashboard/books");
  redirect("/dashboard/books?success=updated");
}

export async function toggleBookStatusAction(
  formData: FormData,
): Promise<void> {
  const session = await requireAdminSession();
  const actorId = parseUserId(session.user.id);

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirectToPublicBooksError("معرّف الكتاب غير صالح.");
  }

  const status = parseStatus(formData.get("status"));

  try {
    await enforceBookActionRateLimit({
      actorId,
      actions: ["STATUS_CHANGED"],
      limit: 20,
      windowMinutes: 1,
    });

    await setBookStatus(id, status);
    await logBookAdminAction({
      bookId: id,
      action: "STATUS_CHANGED",
      actor: { actorId },
      details: { nextStatus: status },
    });
  } catch (error) {
    if (isBookMissingError(error)) {
      redirectToPublicBooksError("الكتاب غير موجود أو تم حذفه.");
    }

    const message =
      error instanceof Error ? error.message : "تعذر تحديث حالة الكتاب.";
    redirect(`/dashboard/books?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/books");
  revalidatePath("/dashboard/books");
  redirect("/dashboard/books?success=status");
}

export async function deleteBookAction(formData: FormData): Promise<void> {
  const session = await requireAdminSession();
  const actorId = parseUserId(session.user.id);

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirectToPublicBooksError("معرّف الكتاب غير صالح.");
  }

  try {
    await enforceBookActionRateLimit({
      actorId,
      actions: ["SOFT_DELETED"],
      limit: 10,
      windowMinutes: 1,
    });

    await softDeleteBook(id);
    await logBookAdminAction({
      bookId: id,
      action: "SOFT_DELETED",
      actor: { actorId },
    });
  } catch (error) {
    if (isBookMissingError(error)) {
      redirectToPublicBooksError("الكتاب غير موجود أو تم حذفه.");
    }

    const message = error instanceof Error ? error.message : "تعذر حذف الكتاب.";
    redirect(`/dashboard/books?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/books");
  revalidatePath("/dashboard/books");
  revalidatePath("/dashboard/books/archive");
  redirect("/dashboard/books?success=deleted");
}

export async function restoreBookAction(formData: FormData): Promise<void> {
  const session = await requireAdminSession();
  const actorId = parseUserId(session.user.id);

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirectToPublicBooksError("معرّف الكتاب غير صالح.");
  }

  try {
    await enforceBookActionRateLimit({
      actorId,
      actions: ["RESTORED"],
      limit: 10,
      windowMinutes: 1,
    });

    await restoreSoftDeletedBook(id);
    await logBookAdminAction({
      bookId: id,
      action: "RESTORED",
      actor: { actorId },
    });
  } catch (error) {
    if (isBookMissingError(error)) {
      redirectToPublicBooksError("الكتاب غير موجود أو تم حذفه.");
    }

    const message =
      error instanceof Error ? error.message : "تعذر استعادة الكتاب.";
    redirect(`/dashboard/books/archive?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/books");
  revalidatePath("/dashboard/books");
  revalidatePath("/dashboard/books/archive");
  redirect("/dashboard/books/archive?success=restored");
}

export async function hardDeleteBookAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  let id: number;
  try {
    id = parseId(formData.get("id"));
  } catch {
    redirect("/dashboard/books/archive?error=id");
  }

  try {
    const { fileUrl } = await hardDeleteBook(id);

    // Delete from Vercel Blob if it's a blob URL
    if (fileUrl) {
      await removeStoredBookPdf(fileUrl);
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر حذف الكتاب نهائياً.";
    redirect(`/dashboard/books/archive?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/books");
  revalidatePath("/dashboard/books");
  revalidatePath("/dashboard/books/archive");
  redirect("/dashboard/books/archive?success=hard_deleted");
}

export async function addBookStageAction(formData: FormData): Promise<void> {
  await requireAdminSession();
  try {
    await createBookStage(formData);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=stage");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "تعذر إضافة المرحلة.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}

export async function addBookGradeAction(formData: FormData): Promise<void> {
  await requireAdminSession();
  try {
    await createBookGrade(formData);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=grade");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message = error instanceof Error ? error.message : "تعذر إضافة الصف.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}

export async function addBookSemesterAction(formData: FormData): Promise<void> {
  await requireAdminSession();
  try {
    await createBookSemester(formData);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=semester");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "تعذر إضافة الفصل.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}

export async function addBookSubjectAction(formData: FormData): Promise<void> {
  await requireAdminSession();
  try {
    await createBookSubject(formData);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=subject");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "تعذر إضافة المادة.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}

export async function deleteBookStageAction(formData: FormData): Promise<void> {
  await requireAdminSession();
  try {
    const id = parseId(formData.get("id"));
    await deleteBookStage(id);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=stage_deleted");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const message = error instanceof Error ? error.message : "تعذر حذف المرحلة.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}

export async function deleteBookGradeAction(formData: FormData): Promise<void> {
  await requireAdminSession();
  try {
    const id = parseId(formData.get("id"));
    await deleteBookGrade(id);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=grade_deleted");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const message = error instanceof Error ? error.message : "تعذر حذف الصف.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}

export async function deleteBookSemesterAction(
  formData: FormData,
): Promise<void> {
  await requireAdminSession();
  try {
    const id = parseId(formData.get("id"));
    await deleteBookSemester(id);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=semester_deleted");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const message = error instanceof Error ? error.message : "تعذر حذف الفصل.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}

export async function deleteBookSubjectAction(
  formData: FormData,
): Promise<void> {
  await requireAdminSession();
  try {
    const id = parseId(formData.get("id"));
    await deleteBookSubject(id);
    revalidatePath("/dashboard/books/options");
    revalidatePath("/dashboard/books/new");
    revalidatePath("/dashboard/books");
    redirect("/dashboard/books/options?success=subject_deleted");
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const message = error instanceof Error ? error.message : "تعذر حذف المادة.";
    redirect(`/dashboard/books/options?error=${encodeURIComponent(message)}`);
  }
}
