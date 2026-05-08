import { requireStudentSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { getStudentClassAnalytics } from "@/lib/student-analytics";
import { notFound } from "next/navigation";

import LeaderboardTable from "@/components/analytics/LeaderboardTable";
import TopStudentBadge from "@/components/analytics/TopStudentBadge";
import { Card } from "@/components/ui/card";

export default async function StudentClassAnalyticsPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;
  const session = await requireStudentSession();
  const classId = Number(params.id);
  if (!Number.isInteger(classId) || classId <= 0) notFound();

  const studentId = parseInt(session.user.id, 10);

  const enr = await prisma.classEnrollment.findUnique({
    where: { classId_studentId: { classId, studentId } },
    select: { status: true, class: { select: { name: true } } },
  });
  if (!enr || enr.status !== "ENROLLED") notFound();

  const data = await getStudentClassAnalytics(classId, studentId);

  return (
    <main className="w-full space-y-5">
      <header className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-indigo-50 to-white p-5">
        <h1 className="text-2xl font-bold text-zinc-900">
          تحليلات الأداء: {enr.class.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          الترتيب يعتمد على: 30% اختبارات، 30% واجبات، 20% حضور، 20% نشاط.
        </p>
      </header>

      {data.me ? (
        <Card className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-zinc-600">ترتيبك الحالي</p>
              <p className="text-3xl font-black text-zinc-900">#{data.me.rank}</p>
            </div>
            <div className="text-left">
              <p className="text-sm text-zinc-600">إجمالي درجتك</p>
              <p className="text-3xl font-black text-indigo-700">
                {data.me.score.total}
              </p>
            </div>
            {data.me.isTopStudent ? (
              <div className="shrink-0">
                <TopStudentBadge />
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}

      <LeaderboardTable rows={data.leaderboard} />
    </main>
  );
}

