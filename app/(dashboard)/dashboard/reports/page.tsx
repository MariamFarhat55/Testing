import Link from "next/link";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireAdminSession } from "@/lib/auth-guards";
import { listDashboardReports } from "@/lib/reports";

import { updateReportStatusAction } from "./actions";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "قيد الانتظار",
  REVIEWED: "تمت المراجعة",
  RESOLVED: "تم الحل",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 border-amber-200",
  REVIEWED: "bg-blue-100 text-blue-800 border-blue-200",
  RESOLVED: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

const ENTITY_LABEL: Record<string, string> = {
  ARTICLE: "مقال",
  QUIZ: "اختبار",
  WORKSHEET: "ورقة عمل",
  GAME: "لعبة",
};

const SUCCESS_MESSAGES: Record<string, string> = {
  status: "تم تحديث حالة البلاغ بنجاح.",
};

type DashboardReportsPageProps = {
  searchParams: Promise<{
    query?: string;
    status?: string;
    entityType?: string;
    page?: string;
    success?: string;
    error?: string;
  }>;
};

export default async function DashboardReportsPage({
  searchParams,
}: DashboardReportsPageProps) {
  await requireAdminSession();

  const params = await searchParams;
  const currentPage = Number(params.page);
  const page =
    Number.isInteger(currentPage) && currentPage > 0 ? currentPage : 1;
  const queryValue = params.query || "";
  const statusValue = params.status || "";
  const entityTypeValue = params.entityType || "";

  const { items, total, totalPages } = await listDashboardReports({
    query: queryValue,
    status:
      statusValue === "PENDING" ||
      statusValue === "REVIEWED" ||
      statusValue === "RESOLVED"
        ? statusValue
        : "",
    entityType:
      entityTypeValue === "ARTICLE" ||
      entityTypeValue === "QUIZ" ||
      entityTypeValue === "WORKSHEET" ||
      entityTypeValue === "GAME"
        ? entityTypeValue
        : "",
    page,
  });

  const successMessage = params.success ? SUCCESS_MESSAGES[params.success] : "";

  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    if (queryValue) query.set("query", queryValue);
    if (statusValue) query.set("status", statusValue);
    if (entityTypeValue) query.set("entityType", entityTypeValue);
    query.set("page", String(nextPage));
    return `/dashboard/reports?${query.toString()}`;
  };

  return (
    <main className="w-full space-y-5">
      <RouteFeedbackToast
        successMessage={successMessage}
        errorMessage={params.error}
      />

      <header className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-zinc-50 to-white p-5">
        <h1 className="text-2xl font-bold text-zinc-900">البلاغات الواردة</h1>
        <p className="mt-1 text-sm text-zinc-600">
          مراجعة بلاغات المقالات والاختبارات وإدارة حالتها.
        </p>
      </header>

      <form className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            name="query"
            defaultValue={queryValue}
            placeholder="ابحث في نص البلاغ أو اسم المبلّغ أو عنوان المحتوى"
            className="h-11 flex-1 rounded-lg border border-zinc-300 px-4 text-sm"
          />
          <select
            name="entityType"
            defaultValue={entityTypeValue}
            className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
          >
            <option value="">كل الأنواع</option>
            <option value="ARTICLE">مقالات</option>
            <option value="QUIZ">اختبارات</option>
            <option value="WORKSHEET">أوراق عمل</option>
            <option value="GAME">ألعاب</option>
          </select>
          <select
            name="status"
            defaultValue={statusValue}
            className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
          >
            <option value="">كل الحالات</option>
            <option value="PENDING">قيد الانتظار</option>
            <option value="REVIEWED">تمت المراجعة</option>
            <option value="RESOLVED">تم الحل</option>
          </select>
          <button
            type="submit"
            className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            بحث
          </button>
          <Link
            href="/dashboard/reports"
            className="inline-flex h-11 items-center rounded-lg border border-zinc-300 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            إعادة ضبط
          </Link>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead>
              <tr className="border-b bg-zinc-50 text-right text-sm text-zinc-700">
                <th className="px-4 py-3 font-semibold">المحتوى</th>
                <th className="px-4 py-3 font-semibold">المبلّغ</th>
                <th className="px-4 py-3 font-semibold">نص البلاغ</th>
                <th className="px-4 py-3 font-semibold">الحالة</th>
                <th className="px-4 py-3 font-semibold">التاريخ</th>
                <th className="px-4 py-3 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((report) => {
                const reporterLabel =
                  report.reporter?.name || report.reporterName || "زائر";

                return (
                  <tr
                    key={report.id}
                    className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none hover:bg-zinc-50/70"
                  >
                    <td className="px-4 py-3 font-semibold text-zinc-900">
                      <div className="space-y-1">
                        <p>{report.entityLabel}</p>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600">
                            {ENTITY_LABEL[report.entityType] ||
                              report.entityType}
                          </span>
                          {report.entityHref ? (
                            <Link
                              href={report.entityHref}
                              target="_blank"
                              className="text-xs text-blue-700 hover:text-blue-600"
                            >
                              فتح المحتوى
                            </Link>
                          ) : (
                            <span className="text-xs text-zinc-500">
                              غير متاح حالياً
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      <div className="space-y-1">
                        <p>{reporterLabel}</p>
                        {report.reporter?.email ? (
                          <p className="text-xs text-zinc-500">
                            {report.reporter.email}
                          </p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {report.message}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[report.status] || "bg-zinc-100 text-zinc-700 border-zinc-200"}`}
                      >
                        {STATUS_LABEL[report.status] || report.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Intl.DateTimeFormat("ar-EG", {
                        dateStyle: "medium",
                      }).format(report.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {report.status !== "REVIEWED" ? (
                          <form action={updateReportStatusAction}>
                            <input type="hidden" name="id" value={report.id} />
                            <input
                              type="hidden"
                              name="status"
                              value="REVIEWED"
                            />
                            <button
                              type="submit"
                              className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              تمت المراجعة
                            </button>
                          </form>
                        ) : null}

                        {report.status !== "RESOLVED" ? (
                          <form action={updateReportStatusAction}>
                            <input type="hidden" name="id" value={report.id} />
                            <input
                              type="hidden"
                              name="status"
                              value="RESOLVED"
                            />
                            <button
                              type="submit"
                              className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              حل البلاغ
                            </button>
                          </form>
                        ) : null}

                        {report.status !== "PENDING" ? (
                          <form action={updateReportStatusAction}>
                            <input type="hidden" name="id" value={report.id} />
                            <input
                              type="hidden"
                              name="status"
                              value="PENDING"
                            />
                            <button
                              type="submit"
                              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                            >
                              إعادة للانتظار
                            </button>
                          </form>
                        ) : null}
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
              لا توجد بلاغات حالياً
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              عند وصول بلاغات جديدة من الواجهة العامة ستظهر هنا.
            </p>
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
