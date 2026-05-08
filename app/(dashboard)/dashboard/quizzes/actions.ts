"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireSession } from "@/lib/auth-guards";
import {
  deleteQuestionImage,
  uploadQuestionImage,
} from "@/lib/question-images";
import {
  createQuiz,
  getDashboardQuizById,
  parseQuizFormData,
  removeQuizAttemptLimit,
  setQuizStatus,
  softDeleteQuiz,
  updateQuiz,
  upsertQuizAttemptLimit,
} from "@/lib/quizzes";
import { r2Put, r2Delete } from "@/lib/r2";
import { isBlobUrl, MAX_PAPER_FILE_SIZE_BYTES, sanitizePaperFileBaseName } from "@/lib/paper-files";

function parseId(input: FormDataEntryValue | null, label: string): number {
  const value = typeof input === "string" ? Number(input) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`معرّف ${label} غير صالح.`);
  }
  return value;
}

function parseStatus(
  input: FormDataEntryValue | null,
): "DRAFT" | "PUBLISHED" | "ARCHIVED" {
  const value = typeof input === "string" ? input : "";
  if (value === "PUBLISHED") return "PUBLISHED";
  if (value === "ARCHIVED") return "ARCHIVED";
  return "DRAFT";
}

function parseUserId(input: string): number {
  const value = Number(input);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف المستخدم غير صالح.");
  }
  return value;
}

type QuestionPayloadWithUpload = {
  clientId?: string;
  body?: string;
  imagePath?: string;
};

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

function getOptionalText(input: FormDataEntryValue | null): string {
  return typeof input === "string" ? input.trim() : "";
}

function getUploadedQuestionImage(
  input: FormDataEntryValue | null,
): File | null {
  if (!(input instanceof File) || !input.name || input.size <= 0) {
    return null;
  }

  return input;
}

function getQuestionPayloadForUploads(
  formData: FormData,
): QuestionPayloadWithUpload[] {
  const rawPayload = formData.get("questionsPayload");
  if (typeof rawPayload !== "string" || !rawPayload.trim()) {
    throw new Error("أضف سؤالاً واحداً على الأقل.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawPayload);
  } catch {
    throw new Error("بيانات الأسئلة غير صالحة.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("بيانات الأسئلة غير صالحة.");
  }

  return parsed.map((item) =>
    item && typeof item === "object" ? (item as QuestionPayloadWithUpload) : {},
  );
}

async function removeStoredQuestionImage(storedPath: string): Promise<void> {
  await deleteQuestionImage(storedPath);
}

async function attachQuestionImagesToPayload(
  formData: FormData,
): Promise<string[]> {
  const title = getOptionalText(formData.get("title")) || "question";
  const payload = getQuestionPayloadForUploads(formData);
  const uploadedPaths: string[] = [];

  for (let index = 0; index < payload.length; index += 1) {
    const question = payload[index];
    const clientId =
      typeof question.clientId === "string" && question.clientId.trim()
        ? question.clientId.trim()
        : `question-${index}`;
    const uploadedImage = getUploadedQuestionImage(
      formData.get(`questionImage-${clientId}`),
    );

    if (!uploadedImage) {
      continue;
    }

    const storedPath = await uploadQuestionImage(
      uploadedImage,
      `${title}-${index + 1}`,
    );
    question.imagePath = storedPath;
    uploadedPaths.push(storedPath);
  }

  formData.set("questionsPayload", JSON.stringify(payload));
  return uploadedPaths;
}

function createStoredPdfFileName(title: string): string {
  const safeBaseName = sanitizePaperFileBaseName(title);
  const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${safeBaseName}-${uniquePart}.pdf`;
}

function isPdfMimeType(value: string): boolean {
  return ["application/pdf", "application/x-pdf"].includes(value);
}

async function saveUploadedQuizPdf(
  file: File,
  title: string,
): Promise<string> {
  if (file.size <= 0) {
    throw new Error("يرجى رفع ملف PDF صالح.");
  }

  if (file.size > MAX_PAPER_FILE_SIZE_BYTES) {
    throw new Error("حجم ملف الاختبار كبير جداً. الحد الأقصى 25MB.");
  }

  const lowerCaseName = file.name.toLowerCase();
  if (!isPdfMimeType(file.type) && !lowerCaseName.endsWith(".pdf")) {
    throw new Error("نوع الملف غير مدعوم. يرجى رفع ملف PDF فقط.");
  }

  const fileName = createStoredPdfFileName(title);
  const key = `quizzes/${fileName}`;

  return r2Put(key, file, "application/pdf");
}

async function removeStoredQuizPdf(storedPath: string): Promise<void> {
  if (!storedPath) return;

  if (isBlobUrl(storedPath)) {
    try {
      await r2Delete(storedPath);
    } catch {
      // Ignore cleanup failures.
    }
  }
}

export async function createQuizAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };
  let uploadedPaths: string[] = [];
  let pdfPath = "";

  try {
    const isPdf = formData.get("isPdf") === "true";
    if (isPdf) {
      const pdfFile = formData.get("pdfFile");
      if (pdfFile instanceof File && pdfFile.name) {
        pdfPath = await saveUploadedQuizPdf(pdfFile, getOptionalText(formData.get("title")) || "quiz");
        formData.set("pdfUrl", pdfPath);
        formData.set("pdfName", pdfFile.name);
        formData.set("pdfSize", String(pdfFile.size));
        formData.set("pdfMimeType", pdfFile.type || "application/pdf");
      } else {
        throw new Error("يرجى رفع ملف PDF قبل حفظ الاختبار.");
      }
      formData.set("questionsPayload", JSON.stringify([]));
    } else {
      uploadedPaths = await attachQuestionImagesToPayload(formData);
    }
    const input = parseQuizFormData(formData);
    await createQuiz(input, actor);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    for (const storedPath of uploadedPaths) {
      await removeStoredQuestionImage(storedPath);
    }
    if (pdfPath) {
      await removeStoredQuizPdf(pdfPath);
    }

    const message =
      error instanceof Error ? error.message : "تعذر حفظ الاختبار حالياً.";
    redirect(`/dashboard/quizzes/new?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/quiz");
  revalidatePath("/dashboard/quizzes");
  redirect("/dashboard/quizzes?success=created");
}

export async function updateQuizAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };
  const id = parseId(formData.get("id"), "الاختبار");
  let uploadedPaths: string[] = [];
  let currentImagePaths = new Set<string>();
  let nextImagePaths = new Set<string>();
  let newPdfPath = "";

  try {
    const existingQuiz = await getDashboardQuizById(id, actor);
    if (!existingQuiz) {
      throw new Error("الاختبار غير موجود أو غير مصرح لك بتعديله.");
    }

    const isPdf = formData.get("isPdf") === "true";
    if (isPdf) {
      const deletePdf = formData.get("deletePdf") === "true";
      const pdfFile = formData.get("pdfFile");
      
      if (deletePdf) {
        formData.set("pdfUrl", "");
        formData.set("pdfName", "");
        formData.set("pdfSize", "");
        formData.set("pdfMimeType", "");
      } else if (pdfFile instanceof File && pdfFile.name) {
        newPdfPath = await saveUploadedQuizPdf(pdfFile, getOptionalText(formData.get("title")) || "quiz");
        formData.set("pdfUrl", newPdfPath);
        formData.set("pdfName", pdfFile.name);
        formData.set("pdfSize", String(pdfFile.size));
        formData.set("pdfMimeType", pdfFile.type || "application/pdf");
      } else if (existingQuiz.pdfUrl) {
        formData.set("pdfUrl", existingQuiz.pdfUrl);
      } else {
        throw new Error("يرجى رفع ملف PDF.");
      }
      formData.set("questionsPayload", JSON.stringify([]));
    } else {
      currentImagePaths = new Set(
        existingQuiz.questions
          .map((question) => question.imagePath)
          .filter((value): value is string => Boolean(value)),
      );

      uploadedPaths = await attachQuestionImagesToPayload(formData);
    }

    const input = parseQuizFormData(formData);
    
    if (!isPdf) {
      nextImagePaths = new Set(
        input.questions
          .map((question) => question.imagePath)
          .filter((value): value is string => Boolean(value)),
      );
    }

    await updateQuiz(id, input, actor);

    const deletePdf = formData.get("deletePdf") === "true";
    if (isPdf && existingQuiz.pdfUrl) {
      if (deletePdf || (newPdfPath && existingQuiz.pdfUrl !== newPdfPath)) {
        await removeStoredQuizPdf(existingQuiz.pdfUrl);
      }
    }

    if (!isPdf) {
      for (const storedPath of currentImagePaths) {
      if (!nextImagePaths.has(storedPath)) {
        await removeStoredQuestionImage(storedPath);
      }
      }
    }
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    if (newPdfPath) {
      await removeStoredQuizPdf(newPdfPath);
    }

    for (const storedPath of uploadedPaths) {
      if (!currentImagePaths.has(storedPath)) {
        await removeStoredQuestionImage(storedPath);
      }
    }

    const message =
      error instanceof Error ? error.message : "تعذر تحديث الاختبار حالياً.";
    redirect(
      `/dashboard/quizzes/${id}/edit?error=${encodeURIComponent(message)}`,
    );
  }

  revalidatePath("/quiz");
  revalidatePath(`/quiz/${id}`);
  revalidatePath(`/quiz/${id}/top`);
  revalidatePath("/dashboard/quizzes");
  redirect("/dashboard/quizzes?success=updated");
}

export async function toggleQuizStatusAction(
  formData: FormData,
): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };
  const id = parseId(formData.get("id"), "الاختبار");
  const status = parseStatus(formData.get("status"));

  try {
    await setQuizStatus(id, status, actor);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر تحديث حالة الاختبار.";
    redirect(`/dashboard/quizzes?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/quiz");
  revalidatePath(`/quiz/${id}`);
  revalidatePath(`/quiz/${id}/top`);
  revalidatePath("/dashboard/quizzes");
  redirect("/dashboard/quizzes?success=status");
}

export async function deleteQuizAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };
  const id = parseId(formData.get("id"), "الاختبار");

  try {
    await softDeleteQuiz(id, actor);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر حذف الاختبار.";
    redirect(`/dashboard/quizzes?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/quiz");
  revalidatePath("/dashboard/quizzes");
  redirect("/dashboard/quizzes?success=deleted");
}

export async function saveQuizAttemptLimitAction(
  formData: FormData,
): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };

  const quizId = parseId(formData.get("quizId"), "الاختبار");
  const studentEmail = String(formData.get("studentEmail") || "");
  const maxAttempts = parseId(formData.get("maxAttempts"), "عدد المحاولات");

  try {
    await upsertQuizAttemptLimit(quizId, studentEmail, maxAttempts, actor);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر حفظ حد المحاولات حالياً.";
    redirect(
      `/dashboard/quizzes/${quizId}/edit?error=${encodeURIComponent(message)}`,
    );
  }

  revalidatePath(`/dashboard/quizzes/${quizId}/edit`);
  redirect(`/dashboard/quizzes/${quizId}/edit?success=limit`);
}

export async function removeQuizAttemptLimitAction(
  formData: FormData,
): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };

  const quizId = parseId(formData.get("quizId"), "الاختبار");
  const limitId = parseId(formData.get("limitId"), "حد المحاولات");

  try {
    await removeQuizAttemptLimit(limitId, actor);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر حذف حد المحاولات حالياً.";
    redirect(
      `/dashboard/quizzes/${quizId}/edit?error=${encodeURIComponent(message)}`,
    );
  }

  revalidatePath(`/dashboard/quizzes/${quizId}/edit`);
  redirect(`/dashboard/quizzes/${quizId}/edit?success=limit-deleted`);
}
