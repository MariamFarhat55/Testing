"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Worksheet {
  id: string;
  source: "external" | "local";
  title: string;
  stage: string;
  grade: string;
  subject: string;
  semester: string;
  fileUrl: string;
  downloadUrl?: string;
  views: number;
  downloads: number;
  classId: number | null;
  class: null;
}

type Params = {
  stage?: string;
  grade?: string;
  subject?: string;
  semester?: string;
  classId?: string;
  query?: string;
};

export default function WorksheetsClient({
  params,
  dbStage,
  dbGrade,
  localPapers = [],
}: {
  params: Params;
  dbStage?: string;
  dbGrade?: string;
  localPapers?: Worksheet[];
}) {
  const router = useRouter();
  const [data, setData] = useState<Worksheet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(params.query || "");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(buildPapersBrowseHref({ ...params, query: searchQuery || undefined }));
  };

  const fetchWorksheets = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/worksheets");
      if (!res.ok) throw new Error("Failed to fetch worksheets");
      const json = await res.json();
      const worksheets = Array.isArray(json.data) ? json.data : [];
      setData(
        worksheets.filter(
          (paper: Worksheet) => paper.source === "external" && paper.fileUrl,
        ),
      );
    } catch (err) {
      console.error(err);
      setError("حدث خطأ أثناء تحميل أوراق العمل.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorksheets();
  }, []);

  const { filteredPapers, currentOptions } = useMemo(() => {
    const formattedLocalPapers = localPapers.map(p => ({
      ...p,
      id: String(p.id),
      source: "local" as const,
      fileUrl: `/api/worksheets/${p.id}/view`,
      downloadUrl: `/api/worksheets/${p.id}/download`,
      class: null,
    })) as Worksheet[];

    const combinedData = [...data, ...formattedLocalPapers];

    const stagePapers = combinedData.filter(
      (p) => p.stage === dbStage && p.grade === dbGrade
    );

    const semesters = Array.from(new Set(stagePapers.map((p) => p.semester))).sort();
    
    // Subjects extracted directly from stagePapers, independent of semester
    const subjects = Array.from(new Set(stagePapers.map((p) => p.subject))).sort();

    let finalPapers = stagePapers;
    if (params.semester) {
      finalPapers = finalPapers.filter((p) => p.semester === params.semester);
    }
    if (params.subject) {
      finalPapers = finalPapers.filter((p) => p.subject === params.subject);
    }
    if (params.classId) {
      if (params.classId === "unassigned") {
         finalPapers = finalPapers.filter(p => !p.classId);
      } else {
         finalPapers = finalPapers.filter(p => String(p.classId) === params.classId);
      }
    }
    
    if (params.query) {
      const q = params.query.toLowerCase();
      finalPapers = finalPapers.filter(p => 
        (p.title || "").toLowerCase().includes(q) || 
        (p.subject || "").toLowerCase().includes(q) || 
        (p.grade || "").toLowerCase().includes(q) ||
        (p.stage || "").toLowerCase().includes(q) ||
        (p.semester || "").toLowerCase().includes(q)
      );
    }

    return {
      filteredPapers: finalPapers,
      currentOptions: { semesters, subjects },
    };
  }, [data, localPapers, dbStage, dbGrade, params.semester, params.subject, params.classId, params.query]);

  function buildPapersBrowseHref(filters: Params): string {
    const query = new URLSearchParams();
  
    if (filters.stage) query.set("stage", filters.stage);
    if (filters.grade) query.set("grade", filters.grade);
    if (filters.semester) query.set("semester", filters.semester);
    if (filters.subject) query.set("subject", filters.subject);
    if (filters.classId) query.set("classId", filters.classId);
    if (filters.query) query.set("query", filters.query);
  
    const queryString = query.toString();
    return queryString ? `/papers?${queryString}` : "/papers";
  }

  function getWorksheetViewHref(paper: Worksheet): string {
    return `/api/worksheets/${encodeURIComponent(paper.id)}/view`;
  }

  if (isLoading) {
    return (
      <section className="space-y-6 pt-4">
        <div>
          <h2 className="text-2xl font-black text-zinc-950 md:text-xl">جاري التحميل...</h2>
          <p className="mt-1 text-sm text-zinc-600">نعمل على إحضار أوراق العمل من الخادم.</p>
        </div>
        <div className="grid grid-cols-3 gap-4 md:grid-cols-1">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-[28px] border border-zinc-200/80 bg-zinc-100 p-5 h-48" />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="space-y-6 pt-4 text-center">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 md:rounded-2xl">
          <p className="text-sm font-bold text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchWorksheets}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
          >
            إعادة المحاولة
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6 pt-4">
      <div className="flex flex-col gap-4 md:flex-col md:items-start md:justify-between sm:gap-4">
        <div>
          <h2 className="text-2xl font-black text-zinc-950 md:text-xl">
            أوراق العمل المتاحة
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            اختر الورقة المناسبة لفتحها مباشرة في نافذة جديدة.
          </p>
        </div>
        
        <form onSubmit={handleSearch} className="flex w-full max-w-md items-center gap-2">
          <input
            type="text"
            placeholder="ابحث باسم الورقة أو المادة أو المرحلة..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-11 flex-1 rounded-lg border border-zinc-300 px-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            بحث
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-1 w-full md:w-auto flex-1">
          <label className="text-xs font-bold text-zinc-500">الفصل الدراسي</label>
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildPapersBrowseHref({ ...params, semester: undefined, subject: undefined })}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                !params.semester
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              الكل
            </Link>
            {currentOptions.semesters.map((semester) => (
              <Link
                key={semester}
                href={buildPapersBrowseHref({ ...params, semester, subject: undefined })}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                  params.semester === semester
                    ? "border-sky-600 bg-sky-600 text-white"
                    : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {semester}
              </Link>
            ))}
          </div>
        </div>

        {currentOptions.subjects.length > 0 && (
          <div className="flex flex-col gap-1 w-full md:w-auto flex-1 border-r border-zinc-200 pr-4 md:border-r-0 md:border-t md:pr-0 md:pt-3">
            <label className="text-xs font-bold text-zinc-500">المادة</label>
            <div className="flex flex-wrap gap-2">
              <Link
                href={buildPapersBrowseHref({ ...params, subject: undefined })}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                  !params.subject
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                الكل
              </Link>
              {currentOptions.subjects.map((subject) => (
                <Link
                  key={subject}
                  href={buildPapersBrowseHref({ ...params, subject })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                    params.subject === subject
                      ? "border-sky-600 bg-sky-600 text-white"
                      : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  {subject}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold text-zinc-700">تصفية حسب الفصل/القسم:</span>
        <Link
          href={buildPapersBrowseHref({ ...params, classId: undefined })}
          className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
            !params.classId
              ? "border-zinc-900 bg-zinc-900 text-white"
              : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          الكل
        </Link>
        <Link
          href={buildPapersBrowseHref({ ...params, classId: "unassigned" })}
          className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
            params.classId === "unassigned"
              ? "border-sky-600 bg-sky-600 text-white"
              : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          عام لجميع الفصول
        </Link>
      </div>

      {filteredPapers.length > 0 ? (
        <div className="grid grid-cols-3 gap-4 md:grid-cols-1">
          {filteredPapers.map((paper) => (
            <article
              key={paper.id}
              className="rounded-[28px] border border-zinc-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                {paper.subject || "عام"}
              </span>
              <h2 className="mt-4 text-xl font-black leading-9 text-zinc-950 md:text-lg md:leading-8">
                {paper.title || "بدون عنوان"}
              </h2>
              <p className="mt-2 text-sm leading-7 text-zinc-600 md:text-xs md:leading-6">
                {paper.stage || "غير محدد"} - {paper.grade || "غير محدد"} - {paper.semester || "غير محدد"} {paper.classId ? "" : "| عام لجميع الفصول"}
              </p>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3">
                <div>
                  <p className="text-[11px] font-bold text-zinc-500">
                    المشاهدات
                  </p>
                  <p className="text-lg font-black text-zinc-900">
                    {paper.views}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-zinc-500">
                    التحميلات
                  </p>
                  <p className="text-lg font-black text-zinc-900">
                    {paper.downloads}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex gap-2 md:flex-col">
                <a
                  href={getWorksheetViewHref(paper)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
                >
                  فتح الورقة
                </a>
                <a
                  href={paper.downloadUrl || paper.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-extrabold text-zinc-700 transition-colors hover:bg-zinc-50"
                >
                  تحميل الورقة
                </a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center md:rounded-2xl">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-200/50">
            <span className="text-2xl">🔍</span>
          </div>
          <h3 className="text-lg font-bold text-zinc-900">لا توجد نتائج</h3>
          <p className="mt-2 max-w-sm text-sm font-medium text-zinc-500">
            عذراً، لم نعثر على أي أوراق عمل تطابق معايير البحث الحالية. يمكنك مسح الفلاتر أو المحاولة بكلمات بحث أخرى.
          </p>
          {(params.query || params.subject || params.semester || params.classId) && (
            <button
              onClick={() => {
                setSearchQuery("");
                router.push(buildPapersBrowseHref({ ...params, query: undefined, subject: undefined, semester: undefined, classId: undefined }));
              }}
              className="mt-6 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm ring-1 ring-inset ring-zinc-300 hover:bg-zinc-50"
            >
              مسح الفلاتر
            </button>
          )}
        </div>
      )}
    </section>
  );
}
