import { notFound } from "next/navigation";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireSession } from "@/lib/auth-guards";
import { listClassOptions } from "@/lib/classes";
import { isAdmin, isTeacher } from "@/lib/permissions";
import { getDashboardQuizById } from "@/lib/quizzes";
import { listBookTaxonomyOptions } from "@/lib/book-taxonomy";

import QuizForm from "../../_components/QuizForm";
import {
  removeQuizAttemptLimitAction,
  saveQuizAttemptLimitAction,
  updateQuizAction,
} from "../../actions";

const SUCCESS_MESSAGES: Record<string, string> = {
  limit: "تم حفظ عدد المحاولات للطالب بنجاح.",
  "limit-deleted": "تم حذف حد المحاولات المخصص بنجاح.",
};

type EditQuizPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ success?: string; error?: string }>;
};

function parseOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return ["", "", "", ""];
  const items = value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => Boolean(item));

  if (items.length >= 2) return items;
  return ["", "", "", ""];
}

export default async function EditQuizPage({
  params,
  searchParams,
}: EditQuizPageProps) {
  const session = await requireSession();
  const { id } = await params;
  const query = await searchParams;

  const quizId = Number(id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    notFound();
  }

  const [quiz, allClasses, options] = await Promise.all([
    getDashboardQuizById(quizId, {
      userId: Number(session.user.id),
      role: session.user.role,
    }),
    listClassOptions(
      isTeacher(session.user.role)
        ? { teacherId: Number(session.user.id) }
        : undefined,
    ),
    listBookTaxonomyOptions(),
  ]);

  if (!quiz) {
    notFound();
  }

  const successMessage = query.success ? SUCCESS_MESSAGES[query.success] : "";

  const defaultClassIds = (quiz as unknown as { classes?: { id: number }[] }).classes?.map(
    (c) => c.id,
  ) ?? [];

  return (
    <main className="space-y-5">
      <RouteFeedbackToast
        successMessage={successMessage}
        errorMessage={query.error}
      />

      <QuizForm
        title="تعديل الاختبار"
        action={updateQuizAction}
        submitLabel="حفظ التعديلات"
        quizId={quiz.id}
        errorMessage={query.error}
        canControlStatus={isAdmin(session.user.role)}
        defaultValues={{
          title: quiz.title,
          subject: quiz.subject || "",
          stage: quiz.stage || "",
          grade: quiz.grade || "",
          semester: quiz.semester || "",
          status: quiz.status,
          pdfUrl: quiz.pdfUrl,
          questions: quiz.questions.map((question) => ({
            body: question.body,
            imagePath: question.imagePath,
            options: parseOptions(question.options),
            correctIndex: question.correctIndex,
          })),
        }}
        allClasses={allClasses}
        defaultClassIds={defaultClassIds}
        stageOptions={options.stages}
        gradeOptions={options.grades}
        subjectOptions={options.subjects}
        semesterOptions={options.semesters}
        isPdfMode={quiz.isPdf}
      />

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
        <header>
          <h2 className="text-lg font-bold text-zinc-900">
            حد المحاولات للطلاب
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            يمكنك تعيين عدد محاولات مخصص لكل طالب عبر بريده الإلكتروني.
          </p>
        </header>

        <form
          action={saveQuizAttemptLimitAction}
          className="grid grid-cols-3 gap-3 md:grid-cols-1"
        >
          <input type="hidden" name="quizId" value={quiz.id} />
          <div className="space-y-1">
            <label
              className="text-sm font-semibold text-zinc-700"
              htmlFor="studentEmail"
            >
              بريد الطالب
            </label>
            <input
              id="studentEmail"
              name="studentEmail"
              type="email"
              className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm"
              placeholder="student@example.com"
              required
            />
          </div>

          <div className="space-y-1">
            <label
              className="text-sm font-semibold text-zinc-700"
              htmlFor="maxAttempts"
            >
              عدد المحاولات
            </label>
            <input
              id="maxAttempts"
              name="maxAttempts"
              type="number"
              min={1}
              max={50}
              defaultValue={1}
              className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm"
              required
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="h-11 w-full rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              حفظ
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-xl border border-zinc-200">
          <table className="w-full min-w-[620px]">
            <thead>
              <tr className="border-b bg-zinc-50 text-right text-sm text-zinc-700">
                <th className="px-3 py-2 font-semibold">الطالب</th>
                <th className="px-3 py-2 font-semibold">البريد</th>
                <th className="px-3 py-2 font-semibold">المحاولات</th>
                <th className="px-3 py-2 font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {quiz.attemptLimits.map((limit) => (
                <tr
                  key={limit.id}
                  className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none"
                >
                  <td className="px-3 py-2 font-semibold text-zinc-900">
                    {limit.student.name}
                  </td>
                  <td className="px-3 py-2 text-zinc-600">
                    {limit.student.email}
                  </td>
                  <td className="px-3 py-2">{limit.maxAttempts}</td>
                  <td className="px-3 py-2">
                    <form action={removeQuizAttemptLimitAction}>
                      <input type="hidden" name="quizId" value={quiz.id} />
                      <input type="hidden" name="limitId" value={limit.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        حذف
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!quiz.attemptLimits.length ? (
          <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-4 text-sm text-zinc-600">
            لا توجد حدود مخصصة حالياً. سيُطبق الحد الافتراضي (محاولة واحدة).
          </p>
        ) : null}
      </section>
    </main>
  );
}
