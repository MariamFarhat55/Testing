import { prisma } from "@/lib/db";
import RoleQuickLink from "../../_components/RoleQuickLink";

import { requireTeacherSession } from "@/lib/auth-guards";
import { getDashboardDisplayName } from "@/lib/permissions";

export default async function TeacherDashboardPage() {
  const session = await requireTeacherSession();
  const displayName = getDashboardDisplayName(
    session.user.name,
    session.user.role,
  );

  const profile = await prisma.user.findUnique({
    where: { id: Number(session.user.id) },
    select: { teacherSubject: true },
  });

  return (
    <main className="w-full space-y-6">
      <section className="dashboard-fade-up rounded-2xl border border-zinc-200 bg-gradient-to-l from-blue-50 to-white p-6 md:p-4">
        <h2 className="text-2xl font-bold text-zinc-900 md:text-xl">
          لوحة المعلم
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          أهلاً {displayName}، يمكنك متابعة المحتوى المخصص لطلابك من هذه اللوحة.
        </p>
        {profile?.teacherSubject ? (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <span>📚</span>
            المادة: {profile.teacherSubject}
          </p>
        ) : null}
      </section>

      <section className="grid grid-cols-3 gap-3 md:grid-cols-1">
        <RoleQuickLink
          href="/dashboard/articles"
          title="مقالاتي"
          description="اكتب مقالاً كمسودة ثم انتظر اعتماد المدير للنشر."
          icon="updates"
          delayClass="dashboard-stagger-1"
        />
        <RoleQuickLink
          href="/dashboard/papers"
          title="أوراق العمل"
          description="ارفع أوراق PDF ونظّمها للطلاب حسب الصف والمادة."
          icon="books"
          delayClass="dashboard-stagger-2"
        />
        <RoleQuickLink
          href="/dashboard/books"
          title="الكتب الدراسية"
          description="استعرض الكتب المنشورة حسب المرحلة والصف والفصل."
          icon="books"
          delayClass="dashboard-stagger-3"
        />
        <RoleQuickLink
          href="/dashboard/quizzes"
          title="الاختبارات"
          description="الانتقال إلى قسم الاختبارات والمتابعة التعليمية."
          icon="quiz"
          delayClass="dashboard-stagger-1"
        />
      </section>
    </main>
  );
}
