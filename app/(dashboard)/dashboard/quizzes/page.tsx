import Link from "next/link";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";
import { listDashboardQuizzes } from "@/lib/quizzes";

import { deleteQuizAction, toggleQuizStatusAction } from "./actions";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "مسودة",
  PUBLISHED: "منشور",
  ARCHIVED: "مؤرشف",
};

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
  PUBLISHED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  ARCHIVED: "bg-zinc-100 text-zinc-700 border-zinc-200",
};

const SUCCESS_MESSAGES: Record<string, string> = {
  created: "تمت إضافة الاختبار بنجاح.",
  updated: "تم تحديث الاختبار بنجاح.",
  deleted: "تم حذف الاختبار بنجاح.",
  status: "تم تحديث حالة الاختبار بنجاح.",
};

type DashboardQuizzesPageProps = {
  searchParams: Promise<{
    query?: string;
    page?: string;
    success?: string;
    error?: string;
  }>;
};

export default async function DashboardQuizzesPage({
  searchParams,
}: DashboardQuizzesPageProps) {
  const params = await searchParams;
  const currentPage = Number(params.page);
  const page =
    Number.isInteger(currentPage) && currentPage > 0 ? currentPage : 1;
  const queryValue = params.query || "";

  const session = await requireSession();
  const actor = {
    userId: Number(session.user.id),
    role: session.user.role,
  };
  const canApprove = isAdmin(actor.role);

  const { items, total, totalPages } = await listDashboardQuizzes(
    {
      query: queryValue,
      page,
    },
    actor,
  );

  const successMessage = params.success ? SUCCESS_MESSAGES[params.success] : "";

  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    if (queryValue) query.set("query", queryValue);
    query.set("page", String(nextPage));
    return `/dashboard/quizzes?${query.toString()}`;
  };

  return (
    <main className="w-full space-y-5">
      <RouteFeedbackToast
        successMessage={successMessage}
        errorMessage={params.error}
      />

      <header className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-zinc-50 to-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">
              إدارة الاختبارات
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              {canApprove
                ? "إنشاء الاختبارات ومراجعتها ونشرها للطلاب."
                : "أنشئ الاختبارات وعدّلها، وسيقوم المدير بالنشر."}
            </p>
          </div>

          <Link
            href="/dashboard/quizzes/new"
            className="rounded-lg bg-accennt px-4 py-2 text-sm font-semibold text-white hover:bg-accennt/90"
          >
            إضافة اختبار
          </Link>
        </div>
      </header>

      <form className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            name="query"
            defaultValue={queryValue}
            placeholder="ابحث بعنوان الاختبار أو الوصف"
            className="h-11 flex-1 rounded-lg border border-zinc-300 px-4 text-sm"
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            بحث
          </button>
          <Link
            href="/dashboard/quizzes"
            className="inline-flex h-11 items-center rounded-lg border border-zinc-300 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            مسح الفلاتر
          </Link>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead>
              <tr className="border-b bg-zinc-50 text-right text-sm text-zinc-700">
                <th className="px-4 py-3 font-semibold">العنوان</th>
                <th className="px-4 py-3 font-semibold">الأسئلة</th>
                <th className="px-4 py-3 font-semibold">المحاولات</th>
                <th className="px-4 py-3 font-semibold">الحالة</th>
                <th className="px-4 py-3 font-semibold">آخر تعديل</th>
                <th className="px-4 py-3 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((quiz) => {
                const nextStatus =
                  quiz.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

                return (
                  <tr
                    key={quiz.id}
                    className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none hover:bg-zinc-50/70"
                  >
                    <td className="px-4 py-3 font-semibold text-zinc-900">
                      <div className="space-y-1">
                        <p>{quiz.title}</p>
                        {quiz.description ? (
                          <p className="text-xs font-normal text-zinc-500">
                            {quiz.description}
                          </p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">{quiz._count.questions}</td>
                    <td className="px-4 py-3">{quiz._count.results}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[quiz.status] || "bg-zinc-100 text-zinc-700 border-zinc-200"}`}
                      >
                        {STATUS_LABEL[quiz.status] || quiz.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Intl.DateTimeFormat("ar-EG", {
                        dateStyle: "medium",
                      }).format(quiz.updatedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/dashboard/quizzes/${quiz.id}/edit`}
                          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                        >
                          تعديل
                        </Link>

                        {canApprove ? (
                          <form action={toggleQuizStatusAction}>
                            <input type="hidden" name="id" value={quiz.id} />
                            <input
                              type="hidden"
                              name="status"
                              value={nextStatus}
                            />
                            <button
                              type="submit"
                              className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              {quiz.status === "PUBLISHED" ? "إخفاء" : "نشر"}
                            </button>
                          </form>
                        ) : null}

                        <form action={deleteQuizAction}>
                          <input type="hidden" name="id" value={quiz.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            حذف
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!items.length ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-bold text-zinc-900">
              لا توجد اختبارات حالياً
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              أضف أول اختبار ليظهر في القائمة.
            </p>
            <Link
              href="/dashboard/quizzes/new"
              className="mt-4 inline-flex rounded-lg bg-accennt px-4 py-2 text-sm font-semibold text-white hover:bg-accennt/90"
            >
              إضافة أول اختبار
            </Link>
          </div>
        ) : null}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
          <p>
            إجمالي النتائج:{" "}
            <span className="font-semibold text-zinc-800">{total}</span>
          </p>

          {totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <Link
                href={pageHref(Math.max(1, page - 1))}
                aria-disabled={page <= 1}
                className={`rounded-lg border border-zinc-300 px-3 py-1.5 font-semibold ${
                  page <= 1
                    ? "pointer-events-none opacity-50"
                    : "hover:bg-zinc-100"
                }`}
              >
                السابق
              </Link>
              <span>
                صفحة {page} من {totalPages}
              </span>
              <Link
                href={pageHref(Math.min(totalPages, page + 1))}
                aria-disabled={page >= totalPages}
                className={`rounded-lg border border-zinc-300 px-3 py-1.5 font-semibold ${
                  page >= totalPages
                    ? "pointer-events-none opacity-50"
                    : "hover:bg-zinc-100"
                }`}
              >
                التالي
              </Link>
            </div>
          ) : null}
        </footer>
      </div>
    </main>
  );
}
