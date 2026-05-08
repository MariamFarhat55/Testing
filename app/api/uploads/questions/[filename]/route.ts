import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

import { NextResponse } from "next/server";

const STORAGE_ROOT = "/tmp/uploads/questions";
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function getMimeType(ext: string): string {
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "application/octet-stream";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
): Promise<NextResponse> {
  const { filename } = await params;

  // Sanitize: only allow simple filenames, no path traversal
  const safe = path.basename(filename);
  const ext = path.extname(safe).toLowerCase();

  if (!safe || safe !== filename || !ALLOWED_EXTENSIONS.has(ext)) {
    return new NextResponse(null, { status: 400 });
  }

  const absolutePath = path.join(STORAGE_ROOT, safe);

  try {
    const fileStats = await stat(absolutePath);

    if (!fileStats.isFile()) {
      return new NextResponse(null, { status: 404 });
    }

    const stream = createReadStream(absolutePath);
    const body = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": getMimeType(ext),
        "Content-Length": String(fileStats.size),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
