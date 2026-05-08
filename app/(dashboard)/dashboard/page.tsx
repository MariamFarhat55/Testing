import StudentCharts from "@/components/analytics/StudentCharts";
import AcademicCalendar from "@/components/calendar/AcademicCalendar";
import { getStudentAnalytics } from "@/lib/analytics";
import { requireSession } from "@/lib/auth-guards";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await requireSession();
  
  if (session.user.role === "STUDENT") {
    return redirect("/dashboard/student");
  }

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");
  const data = await getStudentAnalytics(userId, role);

  return (
    <main className="w-full space-y-5 md:space-y-4">
      <section className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-indigo-50 to-white p-5">
        <h2 className="text-2xl font-bold text-zinc-900 md:text-xl">
          تحليلات الطلاب
        </h2>
        <div className="mt-8">
          <h2 className="mb-4 text-xl font-bold text-zinc-900">
            نظرة عامة على أداء الطلاب
          </h2>
          <StudentCharts
            progressData={data.progressData}
            topStudents={data.topStudents}
            strugglingStudents={data.strugglingStudents}
            classPerformance={data.classPerformance}
            allStudents={data.allStudents}
          />
        </div>
        <p className="mt-1 text-sm text-zinc-600">
          Demo charts + demo calendar are mounted on{" "}
          <span className="font-semibold">/dashboard</span>.
        </p>
      </section>

      <AcademicCalendar role={String(session.user.role || "STUDENT")} />
    </main>
  );
}
