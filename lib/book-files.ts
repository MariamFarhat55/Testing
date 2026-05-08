import { existsSync } from "node:fs";

import { isR2Url } from "@/lib/r2";
import path from "node:path";

export const BOOK_STORAGE_RELATIVE_DIR = path.join("storage", "books");
export const MAX_BOOK_FILE_SIZE_BYTES = 25 * 1024 * 1024;

const PDF_EXTENSION = ".pdf";

function normalizeStoredPath(value: string): string {
  return value.replace(/\\/g, "/").trim();
}

function getBookStorageRootCandidates(): string[] {
  return [
    path.join(process.cwd(), BOOK_STORAGE_RELATIVE_DIR),
    "/tmp/storage/books",
  ];
}

export function getBookStorageRootAbsolutePath(): string {
  return (
    getBookStorageRootCandidates().find((candidate) => existsSync(candidate)) ||
    path.join(process.cwd(), BOOK_STORAGE_RELATIVE_DIR)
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

/** Legacy local path stored as storage/books/filename.pdf */
function isLegacyStoredBookPath(value: string): boolean {
  const normalized = normalizeStoredPath(value);
  return (
    normalized.startsWith("storage/books/") &&
    normalized.endsWith(PDF_EXTENSION) &&
    !normalized.includes("..")
  );
}

export function isStoredBookPath(value: string): boolean {
  return isBlobUrl(value) || isLegacyStoredBookPath(value);
}

export function resolveStoredBookPath(value: string): string {
  if (!isStoredBookPath(value)) {
    throw new Error("مسار الملف غير صالح.");
  }

  if (isBlobUrl(value)) {
    throw new Error("استخدم الرابط المباشر لملفات Blob.");
  }

  const normalized = normalizeStoredPath(value);
  const fileName = path.basename(normalized);

  for (const storageRoot of getBookStorageRootCandidates()) {
    const absolutePath = path.join(storageRoot, fileName);

    if (!absolutePath.startsWith(storageRoot)) {
      continue;
    }

    if (existsSync(absolutePath)) {
      return absolutePath;
    }
  }

  const storageRoot = getBookStorageRootAbsolutePath();
  const absolutePath = path.join(storageRoot, fileName);

  if (!absolutePath.startsWith(storageRoot)) {
    throw new Error("مسار الملف خارج نطاق التخزين المسموح.");
  }

  return absolutePath;
}

export function sanitizeBookFileBaseName(value: string): string {
  const trimmed = value.trim().toLowerCase();
  const sanitized = trimmed
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return sanitized || "book";
}

export function buildStoredBookPath(fileName: string): string {
  return `storage/books/${fileName}`;
}
