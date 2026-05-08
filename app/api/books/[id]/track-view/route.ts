import { NextResponse } from "next/server";

import { getBookById, incrementBookView } from "@/lib/books";
import { isStoredBookPath } from "@/lib/book-files";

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

    await incrementBookView(bookId);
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
