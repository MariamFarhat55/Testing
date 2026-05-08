import { redirect } from "next/navigation";

import StudentCharts from "@/components/analytics/StudentCharts";
import { getStudentAnalytics } from "@/lib/analytics";
import { getOptionalSession } from "@/lib/auth-guards";

export default async function DashboardAnalyticsPage() {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    redirect("/auth/login");
  }

  if (session.user.role === "STUDENT") {
    redirect("/dashboard/student");
  }

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");

  const data = await getStudentAnalytics(userId, role);

  return (
    <main className="w-full space-y-5 md:space-y-4">
      <header className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-indigo-50 to-white p-5">
        <h1 className="text-2xl font-bold text-zinc-900 md:text-xl">
          أداء الطلاب وتحليلات التعلم
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          تعتمد المؤشرات على درجات الاختبارات (30%)، الواجبات (30%)، الحضور (20%)، ونشاط الطالب (20%).
        </p>
      </header>
      
      <StudentCharts 
        progressData={data.progressData}
        topStudents={data.topStudents}
        strugglingStudents={data.strugglingStudents}
        classPerformance={data.classPerformance}
        allStudents={data.allStudents}
      />
    </main>
  );
}

