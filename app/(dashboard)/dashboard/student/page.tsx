import RoleQuickLink from "../../_components/RoleQuickLink";

import { requireStudentSession } from "@/lib/auth-guards";
import { getDashboardDisplayName } from "@/lib/permissions";
import { getStudentRemainingSessions } from "@/lib/sessions";
import { getPersonalAnalytics } from "@/lib/analytics";
import { ProgressLineChart } from "@/components/analytics/PerformanceCharts";

export default async function StudentDashboardPage() {
  const session = await requireStudentSession();
  const displayName = getDashboardDisplayName(
    session.user.name,
    session.user.role,
  );

  const studentId = parseInt(session.user.id, 10);
  const [sessionInfo, analytics] = await Promise.all([
    getStudentRemainingSessions(studentId),
    getPersonalAnalytics(studentId),
  ]);

  return (
    <main className="w-full space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="col-span-1 md:col-span-2 dashboard-fade-up rounded-2xl border border-zinc-200 bg-gradient-to-l from-indigo-50 to-white p-6 md:p-4">
          <h2 className="text-2xl font-bold text-zinc-900 md:text-xl">
            لوحة الطالب
          </h2>
          <p className="mt-2 text-sm text-zinc-600">
            أهلاً {displayName}، هذا مركزك السريع للوصول إلى الموارد التعليمية.
          </p>
        </section>

        <section className="col-span-1 dashboard-fade-up rounded-2xl border border-blue-200 bg-blue-50 p-6 flex flex-col justify-center items-center shadow-sm">
          <h3 className="text-blue-800 font-bold text-lg mb-1">الجلسات المتبقية</h3>
          <div className="text-4xl font-extrabold text-blue-700">
            {sessionInfo?.remaining ?? 0}
          </div>
          <p className="text-xs text-blue-600 mt-2">
            من أصل {sessionInfo?.total ?? 0} جلسة مسجلة
          </p>
        </section>
      </div>

      <section className="dashboard-fade-up rounded-2xl border border-zinc-200 bg-white p-6 md:p-4 shadow-sm">
        <h2 className="text-xl font-bold text-zinc-900 mb-4">أدائك وتقدمك</h2>
        <div className="grid grid-cols-2 gap-4 mb-6 md:grid-cols-1">
          <div className="rounded-xl bg-blue-50 p-4 flex flex-col items-center justify-center border border-blue-100">
            <span className="text-sm text-blue-600 font-bold">مؤشر الأداء العام</span>
            <span className="text-3xl font-extrabold text-blue-700 mt-2">{analytics?.totalScore ?? 0}%</span>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4 flex flex-col items-center justify-center border border-emerald-100">
            <span className="text-sm text-emerald-600 font-bold">الاختبارات المنجزة</span>
            <span className="text-3xl font-extrabold text-emerald-700 mt-2">{analytics?.completedTests ?? 0}</span>
          </div>
        </div>
        
        <ProgressLineChart title="منحنى التقدم (آخر 12 أسبوع)" points={analytics?.progressData || []} />
      </section>

      <section className="grid grid-cols-3 gap-3 md:grid-cols-1">
        <RoleQuickLink
          href="/papers"
          title="أوراق العمل"
          description="تصفح أوراق PDF حسب الصف والفصل والمادة بسهولة."
          icon="books"
          delayClass="dashboard-stagger-1"
        />
        <RoleQuickLink
          href="/books"
          title="الكتب الدراسية"
          description="تصفح الكتب حسب المادة والمرحلة والصف بسهولة."
          icon="books"
          delayClass="dashboard-stagger-2"
        />
        <RoleQuickLink
          href="/quiz"
          title="الاختبارات"
          description="ابدأ الاختبارات وحسّن مستواك الدراسي بشكل مستمر."
          icon="quiz"
          delayClass="dashboard-stagger-3"
        />
        <RoleQuickLink
          href="/"
          title="الصفحة الرئيسية"
          description="ارجع إلى الصفحة الرئيسية واستكشف المحتوى الجديد."
          icon="home"
          delayClass="dashboard-stagger-3"
        />
      </section>
    </main>
  );
}
