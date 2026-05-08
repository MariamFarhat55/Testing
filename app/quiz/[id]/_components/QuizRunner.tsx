"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

type QuizRunnerQuestion = {
  id: number;
  body: string;
  imagePath: string | null;
  options: string[];
};

type QuizRunnerProps = {
  quizId: number;
  title: string;
  timeLimitSec: number | null;
  shuffleQ: boolean;
  shuffleA: boolean;
  questions: QuizRunnerQuestion[];
  maxAttempts: number;
  usedAttempts: number;
  remainingAttempts: number;
  isGuest: boolean;
};

type RunnerQuestion = {
  id: number;
  body: string;
  imagePath: string | null;
  options: Array<{ label: string; originalIndex: number }>;
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTime(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

export default function QuizRunner({
  quizId,
  title,
  timeLimitSec,
  shuffleQ,
  shuffleA,
  questions,
  maxAttempts,
  usedAttempts,
  remainingAttempts,
  isGuest,
}: QuizRunnerProps) {
  const preparedQuestions = useMemo<RunnerQuestion[]>(() => {
    const base = questions.map((question) => ({
      id: question.id,
      body: question.body,
      imagePath: question.imagePath,
      options: question.options.map((label, optionIndex) => ({
        label,
        originalIndex: optionIndex,
      })),
    }));

    const withOptions = base.map((question) => ({
      ...question,
      options: shuffleA ? shuffleArray(question.options) : question.options,
    }));

    return shuffleQ ? shuffleArray(withOptions) : withOptions;
  }, [questions, shuffleA, shuffleQ]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<null | {
    score: number;
    total: number;
    percentage: number;
    durationSec: number;
    usedAttempts: number;
    maxAttempts: number;
  }>(null);

  useEffect(() => {
    if (isFinished) return;

    const interval = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (timeLimitSec && next >= timeLimitSec) {
          window.clearInterval(interval);
          setIsFinished(true);
          return timeLimitSec;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isFinished, timeLimitSec]);

  const currentQuestion = preparedQuestions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const timerLabel =
    timeLimitSec !== null
      ? formatTime(Math.max(0, timeLimitSec - elapsedSec))
      : formatTime(elapsedSec);

  async function handleSubmit(): Promise<void> {
    if (isSubmitting || result) return;

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          durationSec: elapsedSec,
          answers: Object.entries(answers).map(
            ([questionId, selectedIndex]) => ({
              questionId: Number(questionId),
              selectedIndex,
            }),
          ),
        }),
      });

      const data = (await response.json()) as {
        message?: string;
        result?: {
          score: number;
          total: number;
          percentage: number;
          durationSec: number;
          usedAttempts: number;
          maxAttempts: number;
        };
      };

      if (!response.ok || !data.result) {
        throw new Error(data.message || "تعذر إرسال النتيجة حالياً.");
      }

      setResult(data.result);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "تعذر إرسال النتيجة حالياً.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (remainingAttempts <= 0 && !result) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="text-lg font-bold text-amber-900">
          انتهت المحاولات المتاحة
        </h2>
        <p className="mt-1 text-sm text-amber-800">
          {isGuest
            ? "لقد استخدمت محاولة الضيف الوحيدة لهذا الاختبار."
            : `استخدمت ${usedAttempts} من أصل ${maxAttempts} محاولة.`}
        </p>
        <Link
          href={`/quiz/${quizId}/top`}
          className="mt-3 inline-flex rounded-lg border border-amber-300 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
        >
          عرض لوحة الصدارة
        </Link>
      </section>
    );
  }

  if (result) {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-4">
        <h2 className="text-xl font-bold text-emerald-900">
          {isGuest ? "تم احتساب نتيجتك بنجاح" : "تم إرسال نتيجتك بنجاح"}
        </h2>
        <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-1">
          <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
            الدرجة: <span className="font-bold">{result.score}</span> من{" "}
            {result.total}
          </div>
          <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
            النسبة: <span className="font-bold">{result.percentage}%</span>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
            الزمن:{" "}
            <span className="font-bold">{formatTime(result.durationSec)}</span>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
            المحاولات: <span className="font-bold">{result.usedAttempts}</span>{" "}
            / {result.maxAttempts}
          </div>
        </div>
        {isGuest ? (
          <div className="space-y-2">
            <p className="text-sm text-emerald-800">
              نتيجة الضيف لا يتم حفظها في السجل. سجّل الدخول بحساب طالب لحفظ
              محاولاتك القادمة.
            </p>
            <Link
              href={`/auth/login?callbackUrl=${encodeURIComponent(`/quiz/${quizId}`)}`}
              className="inline-flex rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              تسجيل الدخول لحفظ النتائج
            </Link>
          </div>
        ) : null}
        <Link
          href={`/quiz/${quizId}/top`}
          className="inline-flex rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
        >
          عرض لوحة الصدارة
        </Link>
      </section>
    );
  }

  if (isFinished) {
    return (
      <section className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm animate-in fade-in zoom-in-95 duration-300">
        <header className="space-y-1 text-center">
          <h2 className="text-2xl font-bold text-zinc-900">
            جاهز لإرسال إجاباتك؟
          </h2>
          <p className="text-sm text-zinc-600">
            لقد أجبت على {answeredCount} من أصل {preparedQuestions.length} سؤال.
          </p>
        </header>

        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
          <p className="text-center text-sm text-blue-800 leading-relaxed">
            {isGuest
              ? "بصفتك ضيف، سيتم احتساب الدرجة فوراً ولكن لن يتم حفظها في سجل دائم. يمكنك رؤية درجتك ومقارنتها بلوحة الصدارة."
              : "سيتم احتساب هذه المحاولة رسمياً ضمن محاولاتك المتاحة. تأكد من مراجعة إجاباتك قبل الإرسال."}
          </p>
        </div>

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmit}
            className="flex h-12 w-full items-center justify-center rounded-lg bg-emerald-700 text-base font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                جاري إرسال النتيجة...
              </>
            ) : (
              "نعم، أرسل النتيجة الآن"
            )}
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setIsFinished(false)}
            className="h-12 w-full rounded-lg border border-zinc-300 bg-white text-base font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            رجوع لمراجعة الأسئلة
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 animate-in fade-in duration-500">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600">
          <p>
            السؤال {currentIndex + 1} من {preparedQuestions.length}
          </p>
          <p className="font-mono">
            {timeLimitSec !== null ? "الوقت المتبقي" : "الوقت المنقضي"}:{" "}
            <span className={timeLimitSec && (timeLimitSec - elapsedSec) < 60 ? "text-red-600 font-bold animate-pulse" : ""}>
              {timerLabel}
            </span>
          </p>
        </div>
        <div className="h-2 rounded-full bg-zinc-100">
          <div
            className="h-full rounded-full bg-accennt transition-all duration-500"
            style={{
              width: `${((currentIndex + 1) / preparedQuestions.length) * 100}%`,
            }}
          />
        </div>
      </header>

      <article className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 transition-all hover:shadow-inner">
        {currentQuestion.imagePath ? (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentQuestion.imagePath}
              alt={currentQuestion.body}
              className="h-auto max-h-[420px] w-full rounded-lg object-contain"
            />
          </div>
        ) : null}
        <h2 className="text-xl font-bold text-zinc-900 leading-tight">
          {currentQuestion.body}
        </h2>

        <div className="space-y-2 pt-2">
          {currentQuestion.options.map((option, index) => {
            const selected =
              answers[currentQuestion.id] === option.originalIndex;

            return (
              <button
                key={`${currentQuestion.id}-option-${index}`}
                type="button"
                onClick={() => {
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: option.originalIndex,
                  }));
                }}
                className={`w-full rounded-xl border px-4 py-3 text-right text-base transition-all duration-200 ${
                  selected
                    ? "border-accennt bg-accennt/15 text-zinc-950 font-semibold shadow-sm translate-x-1"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                    selected ? "border-accennt bg-accennt text-white" : "border-zinc-300 text-zinc-400"
                  }`}>
                    {String.fromCharCode(65 + index)}
                  </span>
                  {option.label}
                </div>
              </button>
            );
          })}
        </div>
      </article>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-4">
        <p className="text-sm text-zinc-600">
          الإجابات المسجلة:{" "}
          <span className="font-semibold text-zinc-900">{answeredCount}</span> من{" "}
          {preparedQuestions.length}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            السابق
          </button>

          {currentIndex < preparedQuestions.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((prev) =>
                  Math.min(preparedQuestions.length - 1, prev + 1),
                )
              }
              className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
            >
              التالي
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsFinished(true)}
              className="rounded-lg bg-accennt px-5 py-2 text-sm font-semibold text-white transition hover:bg-accennt/90 shadow-md shadow-accennt/20"
            >
              إنهاء الاختبار
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
