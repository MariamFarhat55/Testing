import { NextResponse } from "next/server";

import { isStoredPaperPath } from "@/lib/paper-files";
import { getPaperById, incrementPaperView } from "@/lib/papers";

type RouteParams = {
  params: Promise<{ id: string }>;
};

function isDatabaseUnavailableError(error: unknown): boolean {
  return error instanceof Error
    ? error.message.includes("Can't reach database server")
    : false;
}

export async function POST(_: Request, { params }: RouteParams) {
  const { id } = await params;
  const paperId = Number(id);

  if (!Number.isInteger(paperId) || paperId <= 0) {
    return NextResponse.json({ message: "Invalid paper id" }, { status: 400 });
  }

  try {
    const paper = await getPaperById(paperId);
    if (
      !paper ||
      paper.status !== "PUBLISHED" ||
      !isStoredPaperPath(paper.fileUrl)
    ) {
      return NextResponse.json({ message: "Paper not found" }, { status: 404 });
    }

    await incrementPaperView(paperId);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return NextResponse.json(
        { message: "قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى بعد قليل." },
        { status: 503 },
      );
    }

    throw error;
  }
}
