import path from "node:path";

import { isR2Url, r2Delete, r2Put } from "@/lib/r2";

export const MAX_QUESTION_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const LEGACY_PATH_PREFIX = "/api/uploads/questions/";

function normalizeStoredPath(value: string): string {
  return value.replace(/\\/g, "/").trim();
}

/** Returns true for both legacy local paths and new R2 URLs. */
export function isStoredQuestionImagePath(value: string): boolean {
  const normalized = normalizeStoredPath(value);
  const extension = path.extname(normalized).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(extension) || normalized.includes("..")) {
    return false;
  }

  // Legacy local path
  if (normalized.startsWith(LEGACY_PATH_PREFIX)) {
    return true;
  }

  // Vercel Blob (legacy)
  if (
    normalized.startsWith("https://") &&
    normalized.includes("vercel-storage.com")
  ) {
    return true;
  }

  // Cloudflare R2
  if (isR2Url(normalized)) {
    return true;
  }

  return false;
}

export function sanitizeQuestionImageBaseName(value: string): string {
  const trimmed = value.trim().toLowerCase();
  const sanitized = trimmed
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return sanitized || "question";
}

function getExtensionFromFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (file.type === "image/jpeg" || name.endsWith(".jpg")) return ".jpg";
  if (name.endsWith(".jpeg")) return ".jpeg";
  if (file.type === "image/png" || name.endsWith(".png")) return ".png";
  if (file.type === "image/webp" || name.endsWith(".webp")) return ".webp";
  return null;
}

export async function uploadQuestionImage(
  file: File,
  label: string,
): Promise<string> {
  if (file.size <= 0) {
    throw new Error("يرجى رفع صورة صالحة للسؤال.");
  }

  if (file.size > MAX_QUESTION_IMAGE_SIZE_BYTES) {
    throw new Error("حجم صورة السؤال كبير جداً. الحد الأقصى 5MB.");
  }

  const extension = getExtensionFromFile(file);
  if (!extension) {
    throw new Error("نوع صورة السؤال غير مدعوم. استخدم PNG أو JPG أو WEBP.");
  }

  const safeBase = sanitizeQuestionImageBaseName(label);
  const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const key = `questions/${safeBase}-${uniquePart}${extension}`;

  return r2Put(key, file, file.type || "image/png");
}

export async function deleteQuestionImage(storedPath: string): Promise<void> {
  if (!isStoredQuestionImagePath(storedPath)) return;

  // Legacy local paths — nothing to delete
  if (storedPath.startsWith(LEGACY_PATH_PREFIX)) return;

  try {
    await r2Delete(storedPath);
  } catch {
    // Ignore cleanup failures (already deleted, etc.)
  }
}
