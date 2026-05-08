import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

import { NextResponse } from "next/server";

import { resolveStoredPaperPath } from "@/lib/paper-files";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
): Promise<NextResponse> {
  const { filename } = await params;

  // Sanitize: only allow simple .pdf filenames, no path traversal
  const safe = path.basename(filename);

  if (!safe || safe !== filename || !safe.toLowerCase().endsWith(".pdf")) {
    return new NextResponse(null, { status: 400 });
  }

  try {
    const absolutePath = resolveStoredPaperPath(`storage/papers/${safe}`);
    const fileStats = await stat(absolutePath);

    if (!fileStats.isFile()) {
      return new NextResponse(null, { status: 404 });
    }

    const stream = createReadStream(absolutePath);
    const body = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(fileStats.size),
        "Content-Disposition": `inline; filename="${safe}"`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
