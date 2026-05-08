import Link from "next/link";
import { notFound } from "next/navigation";

import { auth } from "@/lib/auth";
import { isStoredPaperPath } from "@/lib/paper-files";
import { getPaperById, listPublishedPapers } from "@/lib/papers";

import PdfReader from "./_components/PdfReader";
import TrackWorksheetView from "./_components/TrackWorksheetView";

export const dynamic = "force-dynamic";

type PaperReaderPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PaperReaderPage({
  params,
}: PaperReaderPageProps) {
  const { id } = await params;
  const paperId = Number(id);

  if (!Number.isInteger(paperId) || paperId <= 0) {
    notFound();
  }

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
    notFound();
  }

  const relatedPapers = (
    await listPublishedPapers({
      stage: paper.stage,
      grade: paper.grade,
      semester: paper.semester,
      subject: paper.subject,
    }, studentId)
  )
    .filter((item) => item.id !== paper.id)
    .slice(0, 4);

  return (
    <main className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
      <TrackWorksheetView worksheetId={paper.id} />
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="rounded-[28px] border border-zinc-200/80 bg-[linear-gradient(135deg,_rgba(255,251,235,0.92),_rgba(255,255,255,0.98)_45%,_rgba(240,249,255,0.96))] p-5 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-zinc-500">قارئ أوراق العمل</p>
              <h1 className="mt-2 text-3xl font-black text-zinc-950 md:text-2xl">
                {paper.title}
              </h1>
              <p className="mt-2 text-sm text-zinc-600">
                {paper.subject} - {paper.stage} - {paper.grade} -{" "}
                {paper.semester}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/papers?stage=${encodeURIComponent(paper.stage)}&grade=${encodeURIComponent(paper.grade)}&semester=${encodeURIComponent(paper.semester)}&subject=${encodeURIComponent(paper.subject)}`}
                className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-bold text-zinc-700 hover:bg-zinc-50"
              >
                الرجوع للأوراق
              </Link>
              <a
                href={`/api/worksheets/${paper.id}/download`}
                className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-zinc-800"
              >
                تحميل الورقة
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
              fileUrl={`/api/papers/${paper.id}/view`}
              downloadUrl={`/api/worksheets/${paper.id}/download`}
              title={paper.title}
              paperId={paper.id}
            />
          </article>

          <aside className="space-y-4">
            <article className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm md:rounded-2xl">
              <h2 className="text-base font-black text-zinc-900">
                معلومات الورقة
              </h2>
              <div className="mt-3 space-y-2 text-sm text-zinc-700">
                <p>
                  <span className="font-bold">المشاهدات:</span> {paper.views}
                </p>
                <p>
                  <span className="font-bold">التحميلات:</span>{" "}
                  {paper.downloads}
                </p>
                <p>
                  <span className="font-bold">آخر تحديث:</span>{" "}
                  {new Intl.DateTimeFormat("ar", {
                    dateStyle: "medium",
                  }).format(paper.updatedAt)}
                </p>
              </div>
            </article>

            <article className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm md:rounded-2xl">
              <h2 className="text-base font-black text-zinc-900">
                أوراق مرتبطة
              </h2>

              {relatedPapers.length ? (
                <ul className="mt-3 space-y-2">
                  {relatedPapers.map((relatedPaper) => (
                    <li key={relatedPaper.id}>
                      <Link
                        href={`/papers/${relatedPaper.id}`}
                        className="block rounded-xl border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                      >
                        {relatedPaper.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-zinc-500">
                  لا توجد أوراق مرتبطة حالياً.
                </p>
              )}
            </article>
          </aside>
        </section>
      </div>
    </main>
  );
}
