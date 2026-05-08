import { existsSync } from "node:fs";

import { isR2Url } from "@/lib/r2";
import path from "node:path";

export const PAPER_STORAGE_RELATIVE_DIR = path.join("storage", "papers");
export const MAX_PAPER_FILE_SIZE_BYTES = 25 * 1024 * 1024;

const PDF_EXTENSION = ".pdf";

function normalizeStoredPath(value: string): string {
  return value.replace(/\\/g, "/").trim();
}

function getPaperStorageRootCandidates(): string[] {
  return [
    path.join(process.cwd(), PAPER_STORAGE_RELATIVE_DIR),
    "/tmp/storage/papers",
  ];
}

export function getPaperStorageRootAbsolutePath(): string {
  return (
    getPaperStorageRootCandidates().find((candidate) => existsSync(candidate)) ||
    path.join(process.cwd(), PAPER_STORAGE_RELATIVE_DIR)
  );
}

/** Remote URLs: Vercel Blob (legacy) or Cloudflare R2. */
export function isBlobUrl(value: string): boolean {
  if (value.includes("..")) return false;
  if (!value.toLowerCase().endsWith(".pdf")) return false;
  if (isR2Url(value)) return true;
  // Legacy Vercel Blob
  return value.startsWith("https://") && value.includes("vercel-storage.com");
}

/** Legacy local path stored as storage/papers/filename.pdf */
function isLegacyStoredPaperPath(value: string): boolean {
  const normalized = normalizeStoredPath(value);
  return (
    normalized.startsWith("storage/papers/") &&
    normalized.endsWith(PDF_EXTENSION) &&
    !normalized.includes("..")
  );
}

export function isStoredPaperPath(value: string): boolean {
  return isBlobUrl(value) || isLegacyStoredPaperPath(value);
}

export function resolveStoredPaperPath(value: string): string {
  if (!isStoredPaperPath(value)) {
    throw new Error("مسار الملف غير صالح.");
  }

  if (isBlobUrl(value)) {
    throw new Error("استخدم الرابط المباشر لملفات Blob.");
  }

  const normalized = normalizeStoredPath(value);
  const fileName = path.basename(normalized);

  for (const storageRoot of getPaperStorageRootCandidates()) {
    const absolutePath = path.join(storageRoot, fileName);

    if (!absolutePath.startsWith(storageRoot)) {
      continue;
    }

    if (existsSync(absolutePath)) {
      return absolutePath;
    }
  }

  const storageRoot = getPaperStorageRootAbsolutePath();
  const absolutePath = path.join(storageRoot, fileName);

  if (!absolutePath.startsWith(storageRoot)) {
    throw new Error("مسار الملف خارج نطاق التخزين المسموح.");
  }

  return absolutePath;
}

export function sanitizePaperFileBaseName(value: string): string {
  const trimmed = value.trim().toLowerCase();
  const sanitized = trimmed
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return sanitized || "paper";
}

export function buildStoredPaperPath(fileName: string): string {
  return `storage/papers/${fileName}`;
}
