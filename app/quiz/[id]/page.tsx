import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { getOptionalSession } from "@/lib/auth-guards";
import { isStudent } from "@/lib/permissions";
import {
  getPublishedQuizForGuest,
  getPublishedQuizForRunner,
  listStudentQuizAttempts,
} from "@/lib/quizzes";

import { createQuizReportAction } from "./actions";
import QuizRunner from "./_components/QuizRunner";

type QuizPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ report?: string; message?: string }>;
};

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "0:00";
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

const GUEST_QUIZ_ATTEMPTS_COOKIE = "quiz_guest_attempts";

function hasGuestAttemptedQuiz(
  cookieValue: string | undefined,
  quizId: number,
): boolean {
  if (!cookieValue) return false;

  return cookieValue
    .split(",")
    .map((item) => Number(item.trim()))
    .some((id) => id === quizId);
}

export default async function QuizPage({
  params,
  searchParams,
}: QuizPageProps) {
  const session = await getOptionalSession();
  
  if (!session?.user) {
    return null; // Layout handles the unauthenticated UI
  }

  const { id } = await params;
  const query = await searchParams;
  const quizId = Number(id);
  const isStudentSession =
    Boolean(session?.user?.id) && isStudent(session?.user?.role);

  if (!Number.isInteger(quizId) || quizId <= 0) {
    notFound();
  }

  let runnerData: {
    quiz: {
      id: number;
      title: string;
      description: string | null;
      timeLimitSec: number | null;
      shuffleQ: boolean;
      shuffleA: boolean;
      isPdf: boolean;
      pdfUrl: string | null;
    };
    questions: Array<{
      id: number;
      body: string;
      imagePath: string | null;
      options: string[];
      order: number;
    }>;
    maxAttempts: number;
    usedAttempts: number;
    remainingAttempts: number;
    isGuest: boolean;
  };

  try {
    if (isStudentSession) {
      const studentData = await getPublishedQuizForRunner(
        quizId,
        Number(session?.user?.id),
      );

      runnerData = {
        ...studentData,
        isGuest: false,
      };
    } else {
      const guestData = await getPublishedQuizForGuest(quizId);
      const cookieStore = await cookies();
      const guestAttempted = hasGuestAttemptedQuiz(
        cookieStore.get(GUEST_QUIZ_ATTEMPTS_COOKIE)?.value,
        quizId,
      );

      runnerData = {
        ...guestData,
        maxAttempts: 1,
        usedAttempts: guestAttempted ? 1 : 0,
        remainingAttempts: guestAttempted ? 0 : 1,
        isGuest: true,
      };
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "الاختبار غير متاح حالياً.";

    return (
      <main className="min-h-[70vh] space-y-5">
        <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <h1 className="text-xl font-bold text-red-900">تعذر فتح الاختبار</h1>
          <p className="mt-2 text-sm text-red-700">{message}</p>
          <Link
            href="/quiz"
            className="mt-3 inline-flex rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-900 hover:bg-red-100"
          >
            العودة إلى قائمة الاختبارات
          </Link>
        </section>
      </main>
    );
  }

  const attempts = isStudentSession
    ? await listStudentQuizAttempts(quizId, Number(session?.user?.id))
    : [];

  return (
    <main className="min-h-[70vh] space-y-5">
      <header className="rounded-2xl border border-zinc-200 bg-newbg p-5">
        <h1 className="text-2xl font-bold text-zinc-900">
          {runnerData.quiz.title}
        </h1>
        {runnerData.quiz.description ? (
          <p className="mt-1 text-sm text-zinc-600">
            {runnerData.quiz.description}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-zinc-500">
          {runnerData.isGuest
            ? "وضع الضيف: لديك محاولة واحدة فقط ولن يتم حفظ النتيجة في السجل."
            : `المحاولات المتاحة: ${runnerData.remainingAttempts} من أصل ${runnerData.maxAttempts}`}
        </p>
        {runnerData.isGuest ? (
          <p className="mt-2 text-xs text-zinc-600">
            سجّل الدخول بحساب طالب لحفظ نتائجك ضمن المحاولات السابقة ولوحة
            الصدارة.
          </p>
        ) : null}
      </header>

      {runnerData.quiz.isPdf ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
            <svg
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-zinc-900">ملف الاختبار</h2>
          <p className="text-sm text-zinc-600">
            هذا الاختبار عبارة عن ملف PDF. يمكنك عرضه أو تنزيله.
          </p>
          {runnerData.quiz.pdfUrl ? (
            <a
              href={runnerData.quiz.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-6 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              عرض وتنزيل الاختبار
            </a>
          ) : (
            <p className="text-sm text-red-600">ملف الاختبار غير متوفر حالياً.</p>
          )}
        </section>
      ) : (
        <QuizRunner
          quizId={quizId}
          title={runnerData.quiz.title}
          timeLimitSec={runnerData.quiz.timeLimitSec}
          shuffleQ={runnerData.quiz.shuffleQ}
          shuffleA={runnerData.quiz.shuffleA}
          questions={runnerData.questions}
          maxAttempts={runnerData.maxAttempts}
          usedAttempts={runnerData.usedAttempts}
          remainingAttempts={runnerData.remainingAttempts}
          isGuest={runnerData.isGuest}
        />
      )}

      {!runnerData.isGuest && !runnerData.quiz.isPdf ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-zinc-900">
              محاولاتي السابقة
            </h2>
            <Link
              href={`/quiz/${quizId}/top`}
              className="text-sm font-semibold text-blue-700 hover:text-blue-600"
            >
              عرض لوحة الصدارة
            </Link>
          </div>

          {!attempts.length ? (
            <p className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-4 text-sm text-zinc-600">
              لا توجد محاولات مسجلة بعد.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[620px]">
                <thead>
                  <tr className="border-b border-zinc-200 text-right text-sm text-zinc-600">
                    <th className="py-2 font-semibold">الدرجة</th>
                    <th className="py-2 font-semibold">النسبة</th>
                    <th className="py-2 font-semibold">الوقت</th>
                    <th className="py-2 font-semibold">التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((attempt) => {
                    const percentage =
                      attempt.total > 0
                        ? Math.round((attempt.score / attempt.total) * 100)
                        : 0;

                    return (
                      <tr
                        key={attempt.id}
                        className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none"
                      >
                        <td className="py-2 font-semibold text-zinc-900">
                          {attempt.score} / {attempt.total}
                        </td>
                        <td className="py-2">{percentage}%</td>
                        <td className="py-2">
                          {formatDuration(attempt.durationSec)}
                        </td>
                        <td className="py-2 text-zinc-500">
                          {new Intl.DateTimeFormat("ar-EG", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(attempt.takenAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <h2 className="text-base font-bold text-zinc-900">
          تبليغ عن مشكلة في الاختبار
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          إذا لاحظت سؤالاً غير صحيح أو مشكلة فنية يمكنك إرسال بلاغ للمراجعة.
        </p>

        {query.report === "success" ? (
          <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            تم إرسال البلاغ بنجاح. شكراً لمساهمتك.
          </p>
        ) : null}

        {query.report === "error" && query.message ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {query.message}
          </p>
        ) : null}

        <form action={createQuizReportAction} className="mt-4 space-y-3">
          <input type="hidden" name="entityType" value="QUIZ" />
          <input type="hidden" name="entityId" value={quizId} />

          {!session?.user ? (
            <div className="space-y-1">
              <label
                htmlFor="reporterName"
                className="text-sm font-semibold text-zinc-700"
              >
                الاسم
              </label>
              <input
                id="reporterName"
                name="reporterName"
                placeholder="اكتب اسمك"
                className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
              />
            </div>
          ) : null}

          <div className="space-y-1">
            <label
              htmlFor="message"
              className="text-sm font-semibold text-zinc-700"
            >
              سبب البلاغ
            </label>
            <textarea
              id="message"
              name="message"
              rows={4}
              placeholder="اكتب المشكلة التي تريد الإبلاغ عنها"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            إرسال البلاغ
          </button>
        </form>
      </section>
    </main>
  );
}
