import Link from "next/link";
import { notFound } from "next/navigation";

import { getOptionalSession } from "@/lib/auth-guards";
import { isStudent } from "@/lib/permissions";
import {
  getPublishedQuizMetaById,
  getQuizLeaderboard,
  listStudentQuizAttempts,
} from "@/lib/quizzes";

type QuizTopPageProps = {
  params: Promise<{ id: string }>;
};

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "0:00";
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

function formatTakenAt(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function QuizTopPage({ params }: QuizTopPageProps) {
  const session = await getOptionalSession();

  if (!session?.user) {
    return null; // Layout handles the unauthenticated UI
  }

  const { id } = await params;
  const quizId = Number(id);

  if (!Number.isInteger(quizId) || quizId <= 0) {
    notFound();
  }

  let quiz: Awaited<ReturnType<typeof getPublishedQuizMetaById>>;
  let leaderboard: Awaited<ReturnType<typeof getQuizLeaderboard>>;

  try {
    [quiz, leaderboard] = await Promise.all([
      getPublishedQuizMetaById(quizId),
      getQuizLeaderboard(quizId, 20),
    ]);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "تعذر تحميل لوحة الصدارة حالياً.";

    return (
      <main className="min-h-[70vh] space-y-5">
        <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <h1 className="text-xl font-bold text-red-900">
            تعذر تحميل لوحة الصدارة
          </h1>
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

  if (!quiz) {
    notFound();
  }

  const canShowOwnAttempts =
    Boolean(session?.user?.id) && isStudent(session?.user?.role);
  const currentUserId = session?.user?.id ? Number(session.user.id) : null;
  const ownAttempts = canShowOwnAttempts
    ? await listStudentQuizAttempts(quizId, Number(session?.user?.id))
    : [];
  const topThree = leaderboard.slice(0, 3);

  const rankStyles: Record<number, string> = {
    1: "border-amber-300 bg-amber-50 text-amber-900",
    2: "border-slate-300 bg-slate-50 text-slate-900",
    3: "border-orange-300 bg-orange-50 text-orange-900",
  };

  return (
    <main className="min-h-[70vh] space-y-5 rounded-3xl bg-gradient-to-b from-slate-50 via-zinc-50 to-zinc-100 p-3 sm:p-5">
      <header className="dashboard-fade-up mx-auto w-full max-w-4xl rounded-2xl border border-zinc-200 bg-newbg p-5 shadow-sm sm:p-6">
        <h1 className="text-2xl font-bold text-zinc-900 sm:text-3xl">
          لوحة الصدارة
        </h1>
        <p className="mt-2 text-sm text-zinc-600 sm:text-base">{quiz.title}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-zinc-700 sm:text-sm">
          <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5">
            نوع العرض: أفضل النتائج
          </span>
          <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5">
            نطاق النتائج: أعلى 20 طالب
          </span>
          <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5">
            التحديث: مباشر بعد كل محاولة
          </span>
        </div>
        <Link
          href={`/quiz/${quizId}`}
          className="mt-5 inline-flex rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
        >
          العودة إلى الاختبار
        </Link>
      </header>

      <section className="dashboard-fade-up dashboard-stagger-1 mx-auto w-full max-w-4xl rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-zinc-900">أفضل النتائج</h2>

        {!leaderboard.length ? (
          <div className="dashboard-fade-up dashboard-stagger-2 mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center sm:px-6">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-white text-2xl">
              #
            </div>
            <p className="text-base font-semibold text-zinc-800">
              لا توجد نتائج مسجلة حتى الآن.
            </p>
            <p className="mt-1 text-sm text-zinc-600">
              كن أول من يسجل نتيجة في هذا الاختبار.
            </p>
            <Link
              href={`/quiz/${quizId}`}
              className="mt-4 inline-flex rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
            >
              ابدأ الاختبار الآن
            </Link>
          </div>
        ) : (
          <div className="dashboard-fade-up dashboard-stagger-2 mt-4 space-y-4">
            <div className="grid grid-cols-3 gap-3 lg:grid-cols-2 md:grid-cols-1">
              {topThree.map((entry) => (
                <article
                  key={entry.userId}
                  className={`rounded-xl border p-4 shadow-sm ${
                    rankStyles[entry.rank] ??
                    "border-zinc-200 bg-zinc-50 text-zinc-900"
                  }`}
                >
                  <p className="text-xs font-bold">المركز #{entry.rank}</p>
                  <p className="mt-1 truncate text-sm font-semibold">
                    {entry.name}
                    {entry.userId === currentUserId ? " (أنت)" : ""}
                  </p>
                  <p className="mt-2 text-sm">
                    {entry.score} / {entry.total} - {entry.percentage}%
                  </p>
                  <p className="mt-1 text-xs opacity-80">
                    الوقت: {formatDuration(entry.durationSec)}
                  </p>
                </article>
              ))}
            </div>

            <div className="hidden space-y-3 md:block">
              {leaderboard.map((entry) => {
                const isCurrentUser = entry.userId === currentUserId;

                return (
                  <article
                    key={entry.userId}
                    className={`rounded-xl border p-4 shadow-sm ${
                      isCurrentUser
                        ? "border-amber-200 bg-amber-50/80"
                        : "border-zinc-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-zinc-500">
                          الترتيب
                        </p>
                        <p className="mt-1 text-lg font-black text-zinc-900">
                          #{entry.rank}
                        </p>
                      </div>
                      {isCurrentUser ? (
                        <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">
                          أنت
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-3 text-sm font-semibold text-zinc-900">
                      {entry.name}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-zinc-700 sm:grid-cols-1">
                      <InfoBox
                        label="الدرجة"
                        value={`${entry.score} / ${entry.total}`}
                      />
                      <InfoBox
                        label="النسبة"
                        value={`${entry.percentage}%`}
                      />
                      <InfoBox
                        label="الوقت"
                        value={formatDuration(entry.durationSec)}
                      />
                      <InfoBox
                        label="تاريخ الإنجاز"
                        value={formatTakenAt(entry.takenAt)}
                        muted
                      />
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-200 md:hidden">
              <table className="w-full min-w-[720px]">
                <thead className="bg-zinc-50">
                  <tr className="border-b border-zinc-200 text-right text-sm text-zinc-600">
                    <th className="px-3 py-3 font-semibold">الترتيب</th>
                    <th className="px-3 py-3 font-semibold">الاسم</th>
                    <th className="px-3 py-3 font-semibold">الدرجة</th>
                    <th className="px-3 py-3 font-semibold">النسبة</th>
                    <th className="px-3 py-3 font-semibold">الوقت</th>
                    <th className="px-3 py-3 font-semibold">
                      تاريخ الإنجاز
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((entry) => {
                    const isCurrentUser = entry.userId === currentUserId;

                    return (
                      <tr
                        key={entry.userId}
                        className={`border-b border-zinc-100 text-sm text-zinc-700 last:border-none ${
                          isCurrentUser ? "bg-amber-50/80" : "bg-white"
                        }`}
                      >
                        <td className="px-3 py-2.5 font-bold text-zinc-900">
                          #{entry.rank}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-zinc-800">
                          {entry.name}
                          {isCurrentUser ? (
                            <span className="mr-2 rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">
                              أنت
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5">
                          {entry.score} / {entry.total}
                        </td>
                        <td className="px-3 py-2.5">{entry.percentage}%</td>
                        <td className="px-3 py-2.5">
                          {formatDuration(entry.durationSec)}
                        </td>
                        <td className="px-3 py-2.5 text-zinc-500">
                          {formatTakenAt(entry.takenAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {canShowOwnAttempts ? (
        <section className="dashboard-fade-up dashboard-stagger-3 mx-auto w-full max-w-4xl rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-zinc-900">محاولاتي</h2>

          {!ownAttempts.length ? (
            <p className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-4 text-sm text-zinc-600">
              لا توجد لديك محاولات بعد.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="hidden space-y-3 md:block">
                {ownAttempts.map((attempt) => {
                  const percentage =
                    attempt.total > 0
                      ? Math.round((attempt.score / attempt.total) * 100)
                      : 0;

                  return (
                    <article
                      key={attempt.id}
                      className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4"
                    >
                      <div className="grid grid-cols-2 gap-3 text-sm text-zinc-700 sm:grid-cols-1">
                        <InfoBox
                          label="الدرجة"
                          value={`${attempt.score} / ${attempt.total}`}
                        />
                        <InfoBox label="النسبة" value={`${percentage}%`} />
                        <InfoBox
                          label="الوقت"
                          value={formatDuration(attempt.durationSec)}
                        />
                        <InfoBox
                          label="التاريخ"
                          value={formatTakenAt(attempt.takenAt)}
                          muted
                        />
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="overflow-x-auto md:hidden">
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
                    {ownAttempts.map((attempt) => {
                      const percentage =
                        attempt.total > 0
                          ? Math.round((attempt.score / attempt.total) * 100)
                          : 0;

                      return (
                        <tr
                          key={attempt.id}
                          className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none"
                        >
                          <td className="py-2">
                            {attempt.score} / {attempt.total}
                          </td>
                          <td className="py-2">{percentage}%</td>
                          <td className="py-2">
                            {formatDuration(attempt.durationSec)}
                          </td>
                          <td className="py-2 text-zinc-500">
                            {formatTakenAt(attempt.takenAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}

function InfoBox({
  label,
  value,
  muted = false,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="rounded-lg bg-zinc-50 px-3 py-2">
      <p className="text-[11px] font-bold text-zinc-500">{label}</p>
      <p className={`mt-1 font-semibold ${muted ? "text-zinc-600" : ""}`}>
        {value}
      </p>
    </div>
  );
}
