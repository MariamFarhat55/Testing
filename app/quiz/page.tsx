import Link from "next/link";
import { BrainCircuit, Clock3, Trophy } from "lucide-react";

import { getOptionalSession } from "@/lib/auth-guards";
import { isStudent } from "@/lib/permissions";
import {
  listPublishedQuizzes,
  listPublishedQuizFilterOptions,
  listPublishedQuizzesForStudent,
  type PublicQuizFilters,
} from "@/lib/quizzes";

import QuizFilters from "./_components/QuizFilters";

type QuizListPageProps = {
  searchParams: Promise<{
    subject?: string;
    stage?: string;
    grade?: string;
    semester?: string;
    type?: string;
  }>;
};

function formatTime(seconds: number | null): string {
  if (!seconds) return "بدون مؤقت";
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

function normalizeFilter(value?: string): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

function normalizeTypeFilter(value?: string): PublicQuizFilters["type"] {
  return value === "pdf" || value === "interactive" ? value : undefined;
}

function hasActiveFilters(filters: PublicQuizFilters): boolean {
  return Boolean(
    filters.subject ||
      filters.stage ||
      filters.grade ||
      filters.semester ||
      filters.type,
  );
}

export default async function QuizListPage({
  searchParams,
}: QuizListPageProps) {
  const params = await searchParams;
  const session = await getOptionalSession();

  if (!session?.user) {
    return null; // Layout handles the unauthenticated UI
  }

  const filters: PublicQuizFilters = {
    subject: normalizeFilter(params.subject),
    stage: normalizeFilter(params.stage),
    grade: normalizeFilter(params.grade),
    semester: normalizeFilter(params.semester),
    type: normalizeTypeFilter(params.type),
  };
  const studentId =
    session.user && isStudent(session.user.role)
      ? Number(session.user.id)
      : undefined;

  // Students see only quizzes assigned to their classes (or global quizzes)
  const [quizzes, filterOptions] = await Promise.all([
    studentId
      ? listPublishedQuizzesForStudent(studentId, filters)
      : listPublishedQuizzes(filters),
    listPublishedQuizFilterOptions(studentId),
  ]);
  const activeFilters = hasActiveFilters(filters);

  return (
    <main className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-[32px] border border-zinc-200/70 bg-[linear-gradient(135deg,_rgba(240,249,255,0.98),_rgba(255,255,255,0.98)_45%,_rgba(236,253,245,0.96))] p-6 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex items-start justify-between gap-4 md:flex-col md:items-start">
            <div>
              <span className="inline-flex rounded-full border border-sky-200 bg-white/90 px-3 py-1 text-xs font-bold text-sky-700">
                مراجعة وتقييم وتحدي
              </span>
              <h1 className="mt-3 text-4xl font-black text-zinc-950 md:text-3xl">
                الاختبارات والمنافسات
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-zinc-700 md:text-xs md:leading-6">
                اختر اختباراً منشوراً وابدأ التحدي في تجربة واضحة تساعد الطالب
                على المراجعة وتمنح المعلم أداة تقييم أكثر تفاعلاً.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white/90 px-4 py-3 text-right shadow-sm">
              <p className="text-xs font-bold text-zinc-500">
                عدد الاختبارات الحالية
              </p>
              <p className="mt-1 text-3xl font-black text-zinc-950">
                {quizzes.length}
              </p>
            </div>
          </div>
        </header>

        <QuizFilters options={filterOptions} filters={filters} />

        {!quizzes.length ? (
          <section className="rounded-3xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm font-semibold text-zinc-600 md:rounded-2xl">
            {activeFilters ? "لا توجد اختبارات مطابقة للفلاتر المحددة" : "لا توجد اختبارات منشورة حالياً. سيتم عرضها هنا فور نشرها."}
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-4 md:grid-cols-1">
            {quizzes.map((quiz) => (
              <article
                key={quiz.id}
                className="rounded-[28px] border border-zinc-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${quiz.isPdf ? "bg-red-50 text-red-700" : "bg-sky-50 text-sky-700"}`}>
                      {quiz.isPdf ? "اختبار PDF" : "اختبار منشور"}
                    </span>
                    <h2 className="mt-4 text-xl font-black text-zinc-950">
                      {quiz.title}
                    </h2>
                  </div>
                  <span className="rounded-2xl bg-zinc-50 p-3 text-zinc-700">
                    <BrainCircuit className="h-5 w-5" />
                  </span>
                </div>

                {quiz.description ? (
                  <p className="mt-2 text-sm leading-7 text-zinc-600 md:text-xs md:leading-6">
                    {quiz.description}
                  </p>
                ) : null}

                {quiz.subject || quiz.stage || quiz.grade || quiz.semester ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[quiz.subject, quiz.stage, quiz.grade, quiz.semester]
                      .filter((value): value is string => Boolean(value))
                      .map((value) => (
                        <span
                          key={value}
                          className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-bold text-zinc-600"
                        >
                          {value}
                        </span>
                      ))}
                  </div>
                ) : null}

                {!quiz.isPdf ? (
                  <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-1">
                    <div className="rounded-2xl bg-zinc-50 px-4 py-3">
                      <p className="text-[11px] font-bold text-zinc-500">
                        عدد الأسئلة
                      </p>
                      <p className="mt-1 text-2xl font-black text-zinc-950">
                        {quiz.questionsCount}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-zinc-50 px-4 py-3">
                      <p className="text-[11px] font-bold text-zinc-500">
                        المؤقت
                      </p>
                      <p className="mt-1 text-2xl font-black text-zinc-950">
                        {formatTime(quiz.timeLimitSec)}
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    href={`/quiz/${quiz.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
                  >
                    <Clock3 className="h-4 w-4" />
                    {quiz.isPdf ? "فتح الاختبار" : "بدء الاختبار"}
                  </Link>
                  {!quiz.isPdf ? (
                  <Link
                    href={`/quiz/${quiz.id}/top`}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-extrabold text-zinc-700 transition-colors hover:bg-zinc-50"
                  >
                    <Trophy className="h-4 w-4" />
                    لوحة الصدارة
                  </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

