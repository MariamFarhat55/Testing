import { readFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createExternalKey, getExternalWorksheetById } from "@/lib/external-worksheets";
import { isStoredPaperPath } from "@/lib/paper-files";
import { getPaperById, incrementPaperDownload } from "@/lib/papers";
import { streamStoredPaperPdfFile } from "@/lib/paper-stream";

export const runtime = "nodejs";

function parseLocalWorksheetId(id: string): number | null {
  const rawId = id.startsWith("local-") ? id.slice("local-".length) : id;
  const paperId = Number(rawId);
  return Number.isInteger(paperId) && paperId > 0 ? paperId : null;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function toAsciiFileName(value: string): string {
  const base = value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-");
  const safeName = base.replace(/^-|-$/g, "") || "worksheet.pdf";
  return safeName.toLowerCase().endsWith(".pdf") ? safeName : `${safeName}.pdf`;
}

function isPublicWorksheetPath(value: string): boolean {
  const normalized = value.replace(/\\/g, "/").trim();
  return (
    normalized.toLowerCase().endsWith(".pdf") &&
    !normalized.includes("..") &&
    (normalized.startsWith("public/worksheets/") ||
      normalized.startsWith("worksheets/") ||
      normalized.startsWith("/worksheets/"))
  );
}

async function streamPublicWorksheetPdfFile(input: {
  filePath: string;
  title: string;
}): Promise<NextResponse> {
  const safeBaseName = path.basename(input.filePath.replace(/\\/g, "/"));
  const absolutePath = path.join(process.cwd(), "public", "worksheets", safeBaseName);
  const file = await readFile(absolutePath);
  const fileName = toAsciiFileName(input.title || safeBaseName);

  return new NextResponse(file, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(file.byteLength),
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await props.params;
    const localId = parseLocalWorksheetId(id);

    if (localId) {
      const session = await auth();
      const userId = session?.user?.id ? parseInt(session.user.id, 10) : undefined;
      const isStudent = session?.user?.role === "STUDENT";
      const studentId = isStudent ? userId : undefined;

      const paper = await getPaperById(localId, studentId);

      if (
        !paper ||
        paper.status !== "PUBLISHED" ||
        (!isStoredPaperPath(paper.fileUrl) && !isPublicWorksheetPath(paper.fileUrl))
      ) {
        return new NextResponse("Worksheet not found", { status: 404 });
      }

      const response = isPublicWorksheetPath(paper.fileUrl)
        ? await streamPublicWorksheetPdfFile({
            filePath: paper.fileUrl,
            title: paper.title,
          })
        : await streamStoredPaperPdfFile({
            storedPath: paper.fileUrl,
            fileName: `${paper.title}.pdf`,
            inline: false,
          });

      await incrementPaperDownload(localId);
      return response;
    }

    const worksheet = await getExternalWorksheetById(id);

    if (!worksheet || worksheet.status !== "PUBLISHED" || !isHttpUrl(worksheet.fileUrl)) {
      return new NextResponse("Worksheet not found", { status: 404 });
    }

    const key = createExternalKey(worksheet.externalId);

    await prisma.externalWorksheetStats.upsert({
      where: { externalKey: key },
      create: { externalKey: key, externalId: worksheet.externalId, downloads: 1 },
      update: { downloads: { increment: 1 } },
    });

    return NextResponse.redirect(worksheet.fileUrl);
  } catch (error) {
    console.error("Download track error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
