import Link from "next/link";

import { requireAdminSession } from "@/lib/auth-guards";
import { getDashboardBookMetrics, listRecentDashboardBooks } from "@/lib/books";
import { getDashboardDisplayName } from "@/lib/permissions";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "مسودة",
  PUBLISHED: "منشور",
  ARCHIVED: "مؤرشف",
};

const STATUS_CLASS: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  ARCHIVED: "bg-zinc-100 text-zinc-700",
};

type MetricTone = "neutral" | "success" | "warning" | "info";

export default async function AdminDashboardPage() {
  const [session, metrics, recentBooks] = await Promise.all([
    requireAdminSession(),
    getDashboardBookMetrics(),
    listRecentDashboardBooks(6),
  ]);

  const displayName = getDashboardDisplayName(
    session.user.name,
    session.user.role,
  );

  const cards = [
    {
      label: "إجمالي الكتب",
      helper: "كل الكتب غير المحذوفة",
      value: metrics.total,
      tone: "neutral" as MetricTone,
      bg: "from-zinc-50 to-zinc-100",
      icon: "books" as const,
    },
    {
      label: "الكتب المنشورة",
      helper: "المعروض حالياً للزوار",
      value: metrics.published,
      tone: "success" as MetricTone,
      bg: "from-emerald-50 to-emerald-100",
      icon: "publish" as const,
    },
    {
      label: "المسودات",
      helper: "تحتاج مراجعة قبل النشر",
      value: metrics.draft,
      tone: "warning" as MetricTone,
      bg: "from-amber-50 to-amber-100",
      icon: "draft" as const,
    },
    {
      label: "إجمالي التحميلات",
      helper: "من بداية استخدام المنصة",
      value: metrics.downloads,
      tone: "info" as MetricTone,
      bg: "from-blue-50 to-blue-100",
      icon: "downloads" as const,
    },
  ];

  return (
    <main className="w-full space-y-5 md:space-y-4">
      <section className="dashboard-fade-up rounded-2xl border border-zinc-200 bg-gradient-to-l from-zinc-50 to-white p-5 md:p-4">
        <h2 className="text-2xl font-bold text-zinc-900 md:text-xl">
          نظرة عامة
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          أهلاً {displayName}، هذه صورة سريعة عن حالة المحتوى الآن.
        </p>

        <div className="mt-4 grid grid-cols-4 gap-3 md:grid-cols-2 sm:grid-cols-1">
          {cards.map((card, index) => (
            <MetricCard
              key={card.label}
              label={card.label}
              helper={card.helper}
              value={card.value}
              tone={card.tone}
              bg={card.bg}
              icon={card.icon}
              delayClass={`dashboard-stagger-${Math.min(index + 1, 3)}`}
            />
          ))}
        </div>
      </section>

      <section className="dashboard-fade-up dashboard-stagger-1 rounded-2xl border border-zinc-200 bg-white p-5 md:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-zinc-900">
              اختصارات الإدارة
            </h3>
            <p className="text-sm text-zinc-600">
              ابدأ أكثر المهام استخداماً مباشرة.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 md:grid md:w-full md:grid-cols-1">
            <Link
              href="/dashboard/books/new"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 md:text-center"
            >
              إضافة كتاب جديد
            </Link>
            <Link
              href="/dashboard/articles/new"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 md:text-center"
            >
              إضافة مقال جديد
            </Link>
            <Link
              href="/dashboard/books"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 md:text-center"
            >
              عرض الكتب
            </Link>
            <Link
              href="/dashboard/articles"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 md:text-center"
            >
              عرض المقالات
            </Link>
            <Link
              href="/dashboard/reports"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 md:text-center"
            >
              مراجعة البلاغات
            </Link>
            <Link
              href="/dashboard/quizzes"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 md:text-center"
            >
              إدارة الاختبارات
            </Link>
            <Link
              href="/dashboard/books/options"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 md:text-center"
            >
              إدارة الصفوف
            </Link>
            <Link
              href="/dashboard/admin/teachers"
              className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 md:text-center"
            >
              طلبات المعلمين
            </Link>
          </div>
        </div>
      </section>

      <section className="dashboard-fade-up dashboard-stagger-2 rounded-2xl border border-zinc-200 bg-white p-5 md:p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-zinc-900">آخر الكتب المعدلة</h3>
          <Link
            href="/dashboard/books"
            className="text-sm font-semibold text-blue-700 hover:text-blue-600"
          >
            عرض الكل
          </Link>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-zinc-200 text-right text-sm text-zinc-600">
                <th className="py-2 font-semibold">الكتاب</th>
                <th className="py-2 font-semibold">الحالة</th>
                <th className="py-2 font-semibold">التحميلات</th>
                <th className="py-2 font-semibold">آخر تعديل</th>
                <th className="py-2 font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {recentBooks.map((book) => (
                <tr
                  key={book.id}
                  className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none"
                >
                  <td className="py-3 font-semibold text-zinc-900">
                    {book.title}
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        STATUS_CLASS[book.status] || "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      {STATUS_LABEL[book.status] || book.status}
                    </span>
                  </td>
                  <td className="py-3">{book.downloads}</td>
                  <td className="py-3 text-zinc-500">
                    {new Intl.DateTimeFormat("ar-EG", {
                      dateStyle: "medium",
                    }).format(book.updatedAt)}
                  </td>
                  <td className="py-3">
                    <Link
                      href={`/dashboard/books/${book.id}/edit`}
                      className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100"
                    >
                      تعديل
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!recentBooks.length ? (
          <p className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-4 text-sm text-zinc-600">
            لا توجد كتب مضافة بعد. ابدأ بإضافة أول كتاب من الاختصارات أعلاه.
          </p>
        ) : null}
      </section>
    </main>
  );
}

type MetricCardProps = {
  label: string;
  helper: string;
  value: number;
  tone: MetricTone;
  bg: string;
  icon: "books" | "publish" | "draft" | "downloads";
  delayClass: string;
};

function MetricCard({
  label,
  helper,
  value,
  tone,
  bg,
  icon,
  delayClass,
}: MetricCardProps) {
  const toneClass =
    tone === "success"
      ? "text-emerald-700"
      : tone === "warning"
        ? "text-amber-700"
        : tone === "info"
          ? "text-blue-700"
          : "text-zinc-900";

  return (
    <article
      className={`dashboard-fade-up ${delayClass} rounded-xl border border-zinc-200 bg-gradient-to-br ${bg} p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-zinc-500">{label}</p>
        <span className="rounded-md bg-white/80 p-1 text-zinc-600">
          <MetricIcon type={icon} />
        </span>
      </div>
      <p className={`mt-2 text-3xl font-extrabold ${toneClass}`}>{value}</p>
      <p className="mt-1 text-xs text-zinc-600">{helper}</p>
    </article>
  );
}

function MetricIcon({
  type,
}: {
  type: "books" | "publish" | "draft" | "downloads";
}) {
  const common = "h-4 w-4";

  if (type === "books") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M4 4.5A1.5 1.5 0 0 1 5.5 3H16v14H5.5A1.5 1.5 0 0 0 4 18.5V4.5Zm0 0V16"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "publish") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M10 16V6m0 0 3 3m-3-3L7 9"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="4"
          y="14"
          width="12"
          height="3"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    );
  }

  if (type === "draft") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="m5 13 7.8-7.8a1.4 1.4 0 0 1 2 2L7 15H5v-2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M10 3v8m0 0 3-3m-3 3-3-3M4 13v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
