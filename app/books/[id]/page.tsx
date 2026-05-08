import Link from "next/link";
import { notFound } from "next/navigation";

import { getBookById, listPublishedBooks } from "@/lib/books";
import { isStoredBookPath } from "@/lib/book-files";

import PdfReader from "./_components/PdfReader";

type BookReaderPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BookReaderPage({ params }: BookReaderPageProps) {
  const { id } = await params;
  const bookId = Number(id);

  if (!Number.isInteger(bookId) || bookId <= 0) {
    notFound();
  }

  const book = await getBookById(bookId);

  if (!book || book.status !== "PUBLISHED" || !isStoredBookPath(book.fileUrl)) {
    notFound();
  }

  const relatedBooks = (
    await listPublishedBooks({
      stage: book.stage,
      subject: book.subject,
    })
  )
    .filter((item) => item.id !== book.id)
    .slice(0, 4);

  return (
    <main className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="rounded-[28px] border border-zinc-200/80 bg-[linear-gradient(135deg,_rgba(255,251,235,0.92),_rgba(255,255,255,0.98)_45%,_rgba(240,249,255,0.96))] p-5 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-zinc-500">قارئ الكتب</p>
              <h1 className="mt-2 text-3xl font-black text-zinc-950 md:text-2xl">
                {book.title}
              </h1>
              <p className="mt-2 text-sm text-zinc-600">
                {book.subject} - {book.stage} - {book.grade} - {book.semester}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/books"
                className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-bold text-zinc-700 hover:bg-zinc-50"
              >
                الرجوع للكتب
              </Link>
              <a
                href={`/api/books/${book.id}/download`}
                className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-zinc-800"
              >
                تحميل الكتاب
              </a>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-[1.4fr_0.6fr] gap-4 md:grid-cols-1">
          <article className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm md:rounded-2xl">
            <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-bold text-zinc-500">
              المعاينة المباشرة
            </div>
            <PdfReader
              fileUrl={`/api/books/${book.id}/view`}
              title={book.title}
              bookId={book.id}
            />
          </article>

          <aside className="space-y-4">
            <article className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm md:rounded-2xl">
              <h2 className="text-base font-black text-zinc-900">
                معلومات الكتاب
              </h2>
              <div className="mt-3 space-y-2 text-sm text-zinc-700">
                <p>
                  <span className="font-bold">المشاهدات:</span> {book.views}
                </p>
                <p>
                  <span className="font-bold">التحميلات:</span> {book.downloads}
                </p>
                <p>
                  <span className="font-bold">آخر تحديث:</span>{" "}
                  {new Intl.DateTimeFormat("ar", {
                    dateStyle: "medium",
                  }).format(book.updatedAt)}
                </p>
              </div>
            </article>

            <article className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm md:rounded-2xl">
              <h2 className="text-base font-black text-zinc-900">كتب مرتبطة</h2>

              {relatedBooks.length ? (
                <ul className="mt-3 space-y-2">
                  {relatedBooks.map((relatedBook) => (
                    <li key={relatedBook.id}>
                      <Link
                        href={`/books/${relatedBook.id}`}
                        className="block rounded-xl border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                      >
                        {relatedBook.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-zinc-500">
                  لا توجد كتب مرتبطة حالياً.
                </p>
              )}
            </article>
          </aside>
        </section>
      </div>
    </main>
  );
}
