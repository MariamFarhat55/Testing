import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { isStoredPaperPath } from "@/lib/paper-files";
import { getPaperById, incrementPaperDownload } from "@/lib/papers";
import { streamStoredPaperPdfFile } from "@/lib/paper-stream";

export const runtime = "nodejs";

type RouteParams = {
  params: Promise<{ id: string }>;
};

function isDatabaseUnavailableError(error: unknown): boolean {
  return error instanceof Error
    ? error.message.includes("Can't reach database server")
    : false;
}

function isFileAccessError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const maybeCode = (error as NodeJS.ErrnoException).code;
  return (
    maybeCode === "ENOENT" ||
    maybeCode === "EACCES" ||
    error.message.includes("مسار الملف") ||
    error.message.includes("الملف غير موجود")
  );
}

export async function GET(_: Request, { params }: RouteParams) {
  const { id } = await params;
  const paperId = Number(id);

  if (!Number.isInteger(paperId) || paperId <= 0) {
    return NextResponse.json({ message: "Invalid paper id" }, { status: 400 });
  }

  try {
    const session = await auth();
    const userId = session?.user?.id ? parseInt(session.user.id, 10) : undefined;
    const isStudent = session?.user?.role === "STUDENT";
    const studentId = isStudent ? userId : undefined;

    const paper = await getPaperById(paperId, studentId);
    if (
      !paper ||
      paper.status !== "PUBLISHED" ||
      !isStoredPaperPath(paper.fileUrl)
    ) {
      return NextResponse.json({ message: "Paper not found" }, { status: 404 });
    }

    const response = await streamStoredPaperPdfFile({
      storedPath: paper.fileUrl,
      fileName: `${paper.title}.pdf`,
      inline: false,
    });

    await incrementPaperDownload(paperId);
    return response;
  } catch (error) {
    if (isFileAccessError(error)) {
      return NextResponse.json(
        { message: "ملف الورقة غير متوفر حالياً." },
        { status: 404 },
      );
    }

    if (isDatabaseUnavailableError(error)) {
      return NextResponse.json(
        { message: "قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى بعد قليل." },
        { status: 503 },
      );
    }

    throw error;
  }
}
