import AcademicCalendar from "@/components/calendar/AcademicCalendar";
import { requireSession } from "@/lib/auth-guards";

export default async function DashboardCalendarPage() {
  const session = await requireSession();
  return (
    <main className="w-full space-y-5 md:space-y-4">
      <header className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-indigo-50 to-white p-5">
        <h1 className="text-2xl font-bold text-zinc-900 md:text-xl">
          جدول الأنشطة الدراسية
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {session.user.role === "STUDENT"
            ? "عرض فقط للطلاب."
            : "إضافة/تعديل/حذف للأدمن والمعلم."}
        </p>
      </header>
      <AcademicCalendar role={String(session.user.role || "STUDENT")} />
    </main>
  );
}

