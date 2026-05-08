import { NextResponse } from "next/server";

import { getBookById, incrementBookDownload } from "@/lib/books";
import { streamStoredPdfFile } from "@/lib/book-stream";
import { isStoredBookPath } from "@/lib/book-files";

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
  const bookId = Number(id);

  if (!Number.isInteger(bookId) || bookId <= 0) {
    return NextResponse.json({ message: "Invalid book id" }, { status: 400 });
  }

  try {
    const book = await getBookById(bookId);
    if (
      !book ||
      book.status !== "PUBLISHED" ||
      !isStoredBookPath(book.fileUrl)
    ) {
      return NextResponse.json({ message: "Book not found" }, { status: 404 });
    }

    const response = await streamStoredPdfFile({
      storedPath: book.fileUrl,
      fileName: `${book.title}.pdf`,
      inline: false,
    });

    await incrementBookDownload(bookId);
    return response;
  } catch (error) {
    if (isFileAccessError(error)) {
      return NextResponse.json(
        { message: "ملف الكتاب غير متوفر حالياً." },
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
