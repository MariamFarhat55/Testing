import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

import { NextResponse } from "next/server";

import { isBlobUrl, resolveStoredPaperPath } from "@/lib/paper-files";
import { isR2Url, r2GetStream } from "@/lib/r2";

function toAsciiFileName(value: string): string {
  const base = value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
  return base.replace(/^-|-$/g, "") || "paper.pdf";
}

function buildContentDisposition(inline: boolean, safeFileName: string): string {
  return `${inline ? "inline" : "attachment"}; filename="${safeFileName}"`;
}

export async function streamStoredPaperPdfFile(input: {
  storedPath: string;
  fileName?: string;
  inline: boolean;
}): Promise<NextResponse> {
  const rawFileName = input.fileName || "paper.pdf";
  const safeFileName = toAsciiFileName(rawFileName).endsWith(".pdf")
    ? toAsciiFileName(rawFileName)
    : `${toAsciiFileName(rawFileName)}.pdf`;

  // Cloudflare R2 — stream directly via AWS SDK
  if (isR2Url(input.storedPath)) {
    const { stream, contentLength } = await r2GetStream(input.storedPath);

    const headers: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Content-Disposition": buildContentDisposition(input.inline, safeFileName),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    };

    if (contentLength) {
      headers["Content-Length"] = String(contentLength);
    }

    return new NextResponse(stream, { status: 200, headers });
  }

  // Legacy Vercel Blob URL — fetch and proxy
  if (isBlobUrl(input.storedPath)) {
    const blobResponse = await fetch(input.storedPath);
    if (!blobResponse.ok) {
      throw new Error("الملف غير موجود.");
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Content-Disposition": buildContentDisposition(input.inline, safeFileName),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    };

    const contentLength = blobResponse.headers.get("content-length");
    if (contentLength) {
      headers["Content-Length"] = contentLength;
    }

    return new NextResponse(blobResponse.body, { status: 200, headers });
  }

  // Legacy local filesystem path
  const absolutePath = resolveStoredPaperPath(input.storedPath);
  const fileStats = await stat(absolutePath);

  if (!fileStats.isFile()) {
    throw new Error("الملف غير موجود.");
  }

  const fallbackName = path.basename(absolutePath);
  const localFileName = input.fileName || fallbackName;
  const localSafeFileName = toAsciiFileName(localFileName).endsWith(".pdf")
    ? toAsciiFileName(localFileName)
    : `${toAsciiFileName(localFileName)}.pdf`;

  const stream = createReadStream(absolutePath);
  const body = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(fileStats.size),
      "Content-Disposition": buildContentDisposition(input.inline, localSafeFileName),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
