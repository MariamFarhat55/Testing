import Link from "next/link";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireAdminSession } from "@/lib/auth-guards";
import { listDeletedDashboardBooks } from "@/lib/books";

import { restoreBookAction, hardDeleteBookAction } from "../actions";
import { RotateCcw, Trash2 } from "lucide-react";
import { ActionButton } from "./_components/ArchiveActions";
import ExternalBooksArchive from "./_components/ExternalBooksArchive";

const SUCCESS_MESSAGES: Record<string, string> = {
  restored: "تمت استعادة الكتاب بنجاح.",
  hard_deleted: "تم حذف الكتاب نهائياً من النظام ومن مساحة التخزين.",
};

type DashboardBooksArchivePageProps = {
  searchParams: Promise<{
    query?: string;
    page?: string;
    pageSize?: string;
    success?: string;
    error?: string;
  }>;
};

export default async function DashboardBooksArchivePage({
  searchParams,
}: DashboardBooksArchivePageProps) {
  await requireAdminSession();

  const params = await searchParams;
  const currentPage = Number(params.page);
  const currentPageSize = Number(params.pageSize);
  const page =
    Number.isInteger(currentPage) && currentPage > 0 ? currentPage : 1;
  const pageSize = [10, 20, 50].includes(currentPageSize)
    ? currentPageSize
    : 10;

  const { items, total, totalPages } = await listDeletedDashboardBooks({
    query: params.query,
    page,
    pageSize,
  });

  const successMessage = params.success ? SUCCESS_MESSAGES[params.success] : "";
  const queryValue = params.query || "";

  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    if (queryValue) query.set("query", queryValue);
    query.set("pageSize", String(pageSize));
    query.set("page", String(nextPage));
    return `/dashboard/books/archive?${query.toString()}`;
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
              أرشيف الكتب
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              استعرض الكتب المؤرشفة وقم باستعادتها عند الحاجة.
            </p>
          </div>

          <Link
            href="/dashboard/books"
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            الرجوع لإدارة الكتب
          </Link>
        </div>
      </header>

      <form className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            name="query"
            defaultValue={queryValue}
            placeholder="ابحث باسم الكتاب أو المادة أو المرحلة"
            className="h-11 flex-1 rounded-lg border border-zinc-300 px-4 text-sm"
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            بحث
          </button>
          <select
            name="pageSize"
            defaultValue={String(pageSize)}
            className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
          >
            <option value="10">10 / صفحة</option>
            <option value="20">20 / صفحة</option>
            <option value="50">50 / صفحة</option>
          </select>
          <Link
            href="/dashboard/books/archive"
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
                <th className="px-4 py-3 font-semibold">المادة</th>
                <th className="px-4 py-3 font-semibold">المرحلة</th>
                <th className="px-4 py-3 font-semibold">الصف</th>
                <th className="px-4 py-3 font-semibold">الفصل</th>
                <th className="px-4 py-3 font-semibold">تاريخ الحذف</th>
                <th className="px-4 py-3 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((book) => (
                <tr
                  key={book.id}
                  className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none hover:bg-zinc-50/70"
                >
                  <td className="px-4 py-3 font-semibold text-zinc-900">
                    {book.title}
                  </td>
                  <td className="px-4 py-3">{book.subject}</td>
                  <td className="px-4 py-3">{book.stage}</td>
                  <td className="px-4 py-3">{book.grade}</td>
                  <td className="px-4 py-3">{book.semester}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {book.deletedAt
                      ? new Intl.DateTimeFormat("ar-EG", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(book.deletedAt)
                      : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <form action={restoreBookAction}>
                        <input type="hidden" name="id" value={book.id} />
                        <ActionButton
                          variant="outline"
                          className="h-8 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          icon={<RotateCcw className="h-3.5 w-3.5" />}
                        >
                          استعادة
                        </ActionButton>
                      </form>

                      <form action={hardDeleteBookAction}>
                        <input type="hidden" name="id" value={book.id} />
                        <ActionButton
                          variant="destructive"
                          className="h-8"
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                        >
                          حذف نهائي
                        </ActionButton>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!items.length ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-bold text-zinc-900">
              لا توجد كتب محذوفة
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              لا توجد عناصر في الأرشيف حالياً.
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

      {/* External API archived books */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-zinc-900">كتب المصدر الخارجي المؤرشفة</h2>
        <ExternalBooksArchive />
      </div>
    </main>
  );
}
