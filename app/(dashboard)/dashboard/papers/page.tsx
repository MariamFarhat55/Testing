import Link from "next/link";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";
import { fetchExternalWorksheets, toggleExternalWorksheetStatus, deleteExternalWorksheet } from "@/lib/external-worksheets";
import { revalidatePath } from "next/cache";

import DeletePaperDialog from "./_components/DeletePaperDialog";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "مسودة",
  PUBLISHED: "منشور",
  HIDDEN: "مخفي",
  ARCHIVED: "مؤرشف",
};

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
  PUBLISHED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  HIDDEN: "bg-zinc-100 text-zinc-700 border-zinc-200",
  ARCHIVED: "bg-zinc-100 text-zinc-700 border-zinc-200",
};

const SUCCESS_MESSAGES: Record<string, string> = {
  created: "تمت إضافة الورقة بنجاح.",
  updated: "تم تحديث الورقة بنجاح.",
  deleted: "تم حذف الورقة بنجاح.",
  status: "تم تحديث حالة النشر بنجاح.",
};

type DashboardPapersPageProps = {
  searchParams: Promise<{
    query?: string;
    page?: string;
    pageSize?: string;
    success?: string;
    error?: string;
  }>;
};

import { setPaperStatus, softDeletePaper } from "@/lib/papers";

// Next.js server actions for external endpoints
async function handleToggleStatus(formData: FormData) {
  "use server";
  const id = formData.get("id") as string;
  const source = formData.get("source") as "external" | "local" | null;
  const status = formData.get("status") as "PUBLISHED" | "HIDDEN";
  
  if (source === "local" || id.startsWith("local-") || /^\d+$/.test(id)) {
    const localId = parseInt(id.replace("local-", ""), 10);
    // Local papers use DRAFT instead of HIDDEN
    await setPaperStatus(localId, status === "HIDDEN" ? "DRAFT" : "PUBLISHED");
  } else {
    await toggleExternalWorksheetStatus(id, status);
  }
  revalidatePath("/dashboard/papers");
}

async function handleDeleteWorksheet(formData: FormData) {
  "use server";
  const id = formData.get("id") as string;
  const source = formData.get("source") as "external" | "local" | null;
  if (source === "local" || id.startsWith("local-") || /^\d+$/.test(id)) {
    const localId = parseInt(id.replace("local-", ""), 10);
    await softDeletePaper(localId);
  } else {
    await deleteExternalWorksheet(id);
  }
  revalidatePath("/dashboard/papers");
}

export default async function DashboardPapersPage({
  searchParams,
}: DashboardPapersPageProps) {
  const session = await requireSession();
  const canManagePapers = isAdmin(session.user.role);
  const canCreatePapers = canManagePapers || session.user.role === "TEACHER";
  const params = await searchParams;
  const currentPage = Number(params.page);
  const currentPageSize = Number(params.pageSize);
  const page =
    Number.isInteger(currentPage) && currentPage > 0 ? currentPage : 1;
  const pageSize = [10, 20, 50].includes(currentPageSize)
    ? currentPageSize
    : 10;

  // Fetch all external worksheets and filter out ARCHIVED
  let allPapers = await fetchExternalWorksheets();
  allPapers = allPapers.filter(p => p.status !== "ARCHIVED");
  
  // Fetch local papers
  const { prisma } = await import("@/lib/db");
  const localPapers = await prisma.paper.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' }
  });
  
  const formattedLocalPapers = localPapers.map(p => ({
    id: String(p.id),
    source: "local",
    title: p.title,
    stage: p.stage,
    grade: p.grade,
    subject: p.subject,
    semester: p.semester,
    fileUrl: `/api/worksheets/${p.id}/view`,
    downloadUrl: `/api/worksheets/${p.id}/download`,
    views: p.views,
    downloads: p.downloads,
    status: p.status === "DRAFT" ? "HIDDEN" : p.status, // Map DRAFT to HIDDEN for UI consistency
    createdAt: p.createdAt.toISOString(),
  })) as any[];

  allPapers = [...formattedLocalPapers, ...allPapers];

  // Apply search query filter
  const queryValue = params.query || "";
  if (queryValue) {
    const q = queryValue.toLowerCase();
    allPapers = allPapers.filter(p => 
      (p.title || "").toLowerCase().includes(q) || 
      (p.subject || "").toLowerCase().includes(q) || 
      (p.grade || "").toLowerCase().includes(q) ||
      (p.stage || "").toLowerCase().includes(q) ||
      (p.semester || "").toLowerCase().includes(q)
    );
  }

  const total = allPapers.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  
  // Apply pagination
  const papers = allPapers.slice((page - 1) * pageSize, page * pageSize);

  // Compute metrics
  const metrics = {
    total: allPapers.length,
    published: allPapers.filter(p => p.status === "PUBLISHED").length,
    draft: allPapers.filter(p => p.status !== "PUBLISHED").length, // Treating hidden/draft similarly
    downloads: allPapers.reduce((sum, p) => sum + p.downloads, 0),
    views: allPapers.reduce((sum, p) => sum + p.views, 0)
  };

  const successMessage = params.success ? SUCCESS_MESSAGES[params.success] : "";

  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    if (queryValue) query.set("query", queryValue);
    query.set("pageSize", String(pageSize));
    query.set("page", String(nextPage));
    return `/dashboard/papers?${query.toString()}`;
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
            <h1 className="text-2xl font-bold text-zinc-900">إدارة أوراق العمل</h1>
            <p className="mt-1 text-sm text-zinc-600">
              إدارة أوراق العمل المستوردة من النظام الخارجي.
            </p>
          </div>

          {canCreatePapers ? (
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/papers/new-worksheet"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                + إضافة ورقة عمل
              </Link>
              <Link
                href="/dashboard/papers/archive"
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                أرشيف أوراق العمل
              </Link>
            </div>
          ) : null}
        </div>

        <div className="mt-4 grid grid-cols-5 gap-3 md:grid-cols-2 sm:grid-cols-1">
          <MetricTile label="الإجمالي" value={metrics.total} />
          <MetricTile
            label="المنشور"
            value={metrics.published}
            tone="published"
          />
          <MetricTile label="المخفي" value={metrics.draft} tone="draft" />
          <MetricTile
            label="التحميلات"
            value={metrics.downloads}
            tone="downloads"
          />
          <MetricTile label="المشاهدات" value={metrics.views} tone="views" />
        </div>
      </header>

      <form className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            name="query"
            defaultValue={queryValue}
            placeholder="ابحث باسم الورقة أو المادة أو المرحلة"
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
            href="/dashboard/papers"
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
                <th className="px-4 py-3 font-semibold">الحالة</th>
                <th className="px-4 py-3 font-semibold">المشاهدات</th>
                <th className="px-4 py-3 font-semibold">تاريخ الإنشاء</th>
                <th className="px-4 py-3 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {papers.map((paper) => {
                const nextStatus =
                  paper.status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";

                return (
                  <tr
                    key={paper.id}
                    className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none hover:bg-zinc-50/70"
                  >
                    <td className="px-4 py-3 font-semibold text-zinc-900">
                      {paper.title || "-"}
                    </td>
                    <td className="px-4 py-3">{paper.subject || "-"}</td>
                    <td className="px-4 py-3">{paper.stage || "-"}</td>
                    <td className="px-4 py-3">{paper.grade || "-"}</td>
                    <td className="px-4 py-3">{paper.semester || "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[paper.status] || "bg-zinc-100 text-zinc-700 border-zinc-200"}`}
                      >
                        {STATUS_LABEL[paper.status] || paper.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">{paper.views}</td>
                    <td className="px-4 py-3 font-semibold" dir="ltr">
                      {new Date(paper.createdAt).toLocaleDateString("ar-EG")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {paper.status === "PUBLISHED" ? (
                          <>
                            <a
                              href={`/api/worksheets/${encodeURIComponent(paper.id)}/view`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              معاينة
                            </a>
                            <a
                              href={paper.downloadUrl || paper.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                            >
                              تحميل
                            </a>
                          </>
                        ) : null}

                        {canManagePapers ? (
                          <>
                            <Link
                              href={`/dashboard/papers/${paper.id}/edit`}
                              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                            >
                              تعديل
                            </Link>
                            <form action={handleToggleStatus}>
                              <input type="hidden" name="id" value={paper.id} />
                              <input type="hidden" name="source" value={paper.source || "external"} />
                              <input
                                type="hidden"
                                name="status"
                                value={nextStatus}
                              />
                              <button
                                type="submit"
                                className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                              >
                                {paper.status === "PUBLISHED" ? "إخفاء" : "نشر"}
                              </button>
                            </form>
                            <DeletePaperDialog
                              paperId={paper.id}
                              paperTitle={paper.title}
                              action={handleDeleteWorksheet as any}
                            />
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!papers.length ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-bold text-zinc-900">
              لا توجد نتائج حالياً
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              لا توجد أوراق عمل مستوردة تلبي معايير البحث.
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

function MetricTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "published" | "draft" | "downloads" | "views";
}) {
  const toneClass =
    tone === "published"
      ? "text-emerald-700"
      : tone === "draft"
        ? "text-amber-700"
        : tone === "downloads"
          ? "text-blue-700"
          : tone === "views"
            ? "text-sky-700"
            : "text-zinc-900";

  return (
    <article className="rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm">
      <p className="text-xs font-semibold text-zinc-500">{label}</p>
      <p className={`mt-2 text-3xl font-black ${toneClass}`}>{value}</p>
    </article>
  );
}
