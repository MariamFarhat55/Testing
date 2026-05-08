import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { getClassById, getEnrollmentsForClass, getRecordedLessons, getAssignments, getClassCodes } from "@/lib/classes";
import { prisma } from "@/lib/db";
import { getClassLeaderboard, getClassProgressSeries } from "@/lib/student-analytics";
import Link from "next/link";
import { notFound } from "next/navigation";
import { generateCodesAction, handleEnrollmentAction } from "./actions";
import { FileText } from "lucide-react";
import LeaderboardTable from "@/components/analytics/LeaderboardTable";
import { LeaderboardBarChart, ProgressLineChart } from "@/components/analytics/PerformanceCharts";
import StudentHeatmap from "@/components/analytics/StudentHeatmap";
import ClassCalendar from "@/components/calendar/ClassCalendar";
import { MarkAttendanceButton } from "@/components/attendance/MarkAttendanceButton";

export default async function ClassDetailsPage(props: { params: Promise<{ id: string }>, searchParams: Promise<{ tab?: string }> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const session = await requireTeacherOrAdminSession();

  const classId = parseInt(params.id, 10);
  const cls = await getClassById(classId);

  if (!cls) {
    notFound();
  }

  // Ensure teacher owns it or is admin
  if (session.user.role === "TEACHER" && cls.teacherId !== parseInt(session.user.id, 10)) {
    notFound();
  }

  const activeTab = searchParams.tab || "students";

  const enrollments = await getEnrollmentsForClass(classId);
  const lessons = await getRecordedLessons(classId);
  const assignments = await getAssignments(classId);
  const codes = await getClassCodes(classId);
  
  const enrolledStudents = enrollments.filter(e => e.status === "ENROLLED");
  const pendingRequests = enrollments.filter(e => e.status === "PENDING");
  const books = await prisma.book.findMany({ where: { classId, deletedAt: null } });
  const papers = await prisma.paper.findMany({ where: { classId, deletedAt: null } });
  const quizzes = await prisma.quiz.findMany({ where: { classId, deletedAt: null } });

  const leaderboard = activeTab === "leaderboard" || activeTab === "analytics"
    ? await getClassLeaderboard(classId)
    : [];
  const progressSeries = activeTab === "analytics"
    ? await getClassProgressSeries(classId, 12)
    : [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {cls.name}
            </h1>
            <p className="text-gray-500">{cls.description}</p>
          </div>
          <div className="flex gap-2">
            {cls.meetingLink && (
              <a
                href={cls.meetingLink}
                target="_blank"
                className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-bold"
              >
                بدء الميتينج
              </a>
            )}
            <div className="flex bg-blue-100 text-blue-700 px-4 py-2 rounded-lg font-medium text-sm">
              نظام الانضمام:{" "}
              {cls.requiresCode
                ? "مغلق بكود الدخول"
                : "مفتوح بطلب (قيد المراجعة)"}
            </div>
          </div>
        </div>
      </div>

      <div className="flex space-x-2 space-x-reverse border-b pb-2 mb-6">
        <Link
          href="?tab=students"
          className={`px-4 py-2 font-bold rounded-t-lg ${activeTab === "students" ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}
        >
          الطلاب ({enrolledStudents.length})
        </Link>
        <Link
          href="?tab=requests"
          className={`px-4 py-2 font-bold rounded-t-lg ${activeTab === "requests" ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}
        >
          طلبات الانضمام والأكواد{" "}
          {pendingRequests.length > 0 && (
            <span className="bg-red-500 text-white rounded-full px-2 py-0.5 text-xs mr-1">
              {pendingRequests.length}
            </span>
          )}
        </Link>
        <Link
          href="?tab=resources"
          className={`px-4 py-2 font-bold rounded-t-lg ${activeTab === "resources" ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}
        >
          المصادر والحصص
        </Link>
        <Link
          href="?tab=assignments"
          className={`px-4 py-2 font-bold rounded-t-lg ${activeTab === "assignments" ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}
        >
          الواجبات والتسليمات
        </Link>
        <Link
          href="?tab=analytics"
          className={`px-4 py-2 font-bold rounded-t-lg ${activeTab === "analytics" ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}
        >
          تحليلات الأداء
        </Link>
        <Link
          href="?tab=leaderboard"
          className={`px-4 py-2 font-bold rounded-t-lg ${activeTab === "leaderboard" ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}
        >
          الترتيب
        </Link>
        <Link
          href="?tab=calendar"
          className={`px-4 py-2 font-bold rounded-t-lg ${activeTab === "calendar" ? "bg-blue-50 text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}
        >
          التقويم
        </Link>
      </div>

      {activeTab === "students" && (
        <div className="space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-bold">الطلاب المسجلين</h2>
            <Link
              href={`/dashboard/classes/${classId}/students/add`}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
            >
              + إضافة طالب
            </Link>
          </div>
          <div className="bg-white rounded-xl shadow-sm border">
            <table className="w-full text-right">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-4 font-bold border-b text-right">
                    اسم الطالب
                  </th>
                  <th className="p-4 font-bold border-b text-center">
                    الرصيد المتبقي
                  </th>
                  <th className="p-4 font-bold border-b text-center">
                    تسجيل حضور اليوم
                  </th>
                  <th className="p-4 font-bold border-b text-left">
                    إدارة الطالب
                  </th>
                </tr>
              </thead>
              <tbody>
                {enrolledStudents.map((e) => (
                  <tr
                    key={e.id}
                    className="border-b last:border-0 hover:bg-gray-50"
                  >
                    <td className="p-4">
                      <div className="font-medium text-gray-900">
                        {e.student.name}
                      </div>
                      <div className="text-xs text-gray-500" dir="ltr">
                        {e.student.email}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-bold ${
                          (e.student as any).studentSession?.remaining > 0
                            ? "bg-blue-100 text-blue-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {(e.student as any).studentSession?.remaining ?? 0} حصة
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <MarkAttendanceButton
                        studentId={e.student.id}
                        classId={classId}
                        studentName={e.student.name}
                        remainingBalance={
                          (e.student as any).studentSession?.remaining ?? 0
                        }
                      />
                    </td>
                    <td className="p-4 text-left">
                      <Link
                        href={`/dashboard/classes/${classId}/students/${e.student.id}`}
                        className="text-blue-600 hover:underline text-sm font-medium"
                      >
                        عرض الملف والملاحظات
                      </Link>
                    </td>
                  </tr>
                ))}
                {enrolledStudents.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-400">
                      لا يوجد طلاب بعد
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "requests" && (
        <div className="space-y-8">
          {/* Pending Requests */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-bold mb-4">
              طلبات الانضمام قيد المراجعة ({pendingRequests.length})
            </h2>
            <div className="space-y-3">
              {pendingRequests.map((r) => (
                <div
                  key={r.id}
                  className="flex justify-between items-center bg-amber-50 border border-amber-100 p-4 rounded-lg"
                >
                  <div>
                    <h3 className="font-bold text-gray-900">
                      {r.student.name}
                    </h3>
                    <p className="text-sm text-gray-500">{r.student.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <form action={handleEnrollmentAction}>
                      <input
                        type="hidden"
                        name="enrollmentId"
                        value={r.id.toString()}
                      />
                      <input
                        type="hidden"
                        name="classId"
                        value={classId.toString()}
                      />
                      <input type="hidden" name="status" value="ENROLLED" />
                      <button
                        type="submit"
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold text-sm"
                      >
                        موافقة
                      </button>
                    </form>
                    <form action={handleEnrollmentAction}>
                      <input
                        type="hidden"
                        name="enrollmentId"
                        value={r.id.toString()}
                      />
                      <input
                        type="hidden"
                        name="classId"
                        value={classId.toString()}
                      />
                      <input type="hidden" name="status" value="REJECTED" />
                      <button
                        type="submit"
                        className="bg-red-100 hover:bg-red-200 text-red-600 px-4 py-2 rounded-lg font-bold text-sm"
                      >
                        رفض وحذف
                      </button>
                    </form>
                  </div>
                </div>
              ))}
              {pendingRequests.length === 0 && (
                <p className="text-gray-500">
                  لا توجد طلبات انضمام في انتظار المراجعة.
                </p>
              )}
            </div>
          </div>

          {/* Join Codes Generator (only if requiresCode is true or they want to generate anyway) */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-bold mb-1">
                  أكواد الدخول (استخدام لمرة واحدة)
                </h2>
                <p className="text-sm text-gray-500">
                  قم بتوليد أكواد وأرسلها للطلاب لدخول الفصل. كل كود يُستخدم
                  لطالب واحد فقط وتحديداً إذا كان الانضمام مغلقاً بكود.
                </p>
              </div>
              <form action={generateCodesAction} className="flex gap-2">
                <input
                  type="hidden"
                  name="classId"
                  value={classId.toString()}
                />
                <input
                  type="number"
                  name="count"
                  min={1}
                  max={100}
                  defaultValue={10}
                  className="border border-gray-300 w-20 px-3 rounded-lg"
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold"
                >
                  توليد أكواد
                </button>
              </form>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {codes.map((c) => (
                <div
                  key={c.id}
                  className={`p-3 border rounded-xl flex flex-col justify-center items-center ${c.isUsed ? "bg-gray-100 border-gray-200 opacity-60" : "bg-blue-50 border-blue-200"}`}
                >
                  <span className="font-mono font-bold text-lg tracking-widest text-gray-900 mb-1">
                    {c.code}
                  </span>
                  {c.isUsed ? (
                    <span className="text-[10px] bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full truncate max-w-full text-center">
                      مستخدم ({c.usedBy?.name})
                    </span>
                  ) : (
                    <span className="text-[10px] bg-green-200 text-green-800 px-2 py-0.5 rounded-full">
                      متاح وغير مستخدم
                    </span>
                  )}
                </div>
              ))}
              {codes.length === 0 && (
                <p className="text-gray-400 col-span-full">
                  لم يتم توليد أي أكواد لهذا الفصل بعد.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "resources" && (
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex justify-between">
              <h2 className="text-xl font-bold">الحصص المسجلة</h2>
              <Link
                href={`/dashboard/classes/${classId}/lessons/new`}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
              >
                + إضافة حصة
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lessons.map((l) => (
                <div
                  key={l.id}
                  className="bg-white p-4 rounded-xl border shadow-sm"
                >
                  <h3 className="font-bold">{l.title}</h3>
                  <p className="text-sm text-gray-500 mb-2">{l.description}</p>
                  <a
                    href={l.videoUrl}
                    target="_blank"
                    className="text-sm bg-red-100 text-red-600 px-3 py-1 rounded inline-block"
                  >
                    مشاهدة التسجيل
                  </a>
                </div>
              ))}
              {lessons.length === 0 && (
                <p className="text-gray-400">لا توجد حصص مسجلة</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">
                ملازم وأوراق عمل واختبارات الفصل
              </h2>
              <div className="flex gap-2">
                <Link
                  href={`/dashboard/books/new?classId=${classId}`}
                  className="text-xs bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg font-bold hover:bg-blue-200"
                >
                  + إضافة ملزمة
                </Link>
                <Link
                  href={`/dashboard/papers/new?classId=${classId}`}
                  className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-lg font-bold hover:bg-green-200"
                >
                  + إضافة ورقة عمل
                </Link>
                <Link
                  href={`/dashboard/quizzes/new?classId=${classId}`}
                  className="text-xs bg-purple-100 text-purple-700 px-3 py-1.5 rounded-lg font-bold hover:bg-purple-200"
                >
                  + إضافة اختبار
                </Link>
              </div>
            </div>
            <p className="text-sm text-gray-500">
              ملاحظة: عند الإضافة من هنا يتم ربط المحتوى بهذا الفصل تلقائياً.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {books.map((b) => (
                <div
                  key={b.id}
                  className="bg-blue-50 p-4 rounded-xl border border-blue-100"
                >
                  <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded mb-2 inline-block">
                    ملزمة
                  </span>
                  <h3 className="font-bold">{b.title}</h3>
                </div>
              ))}
              {papers.map((p) => (
                <div
                  key={p.id}
                  className="bg-green-50 p-4 rounded-xl border border-green-100"
                >
                  <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded mb-2 inline-block">
                    ورقة عمل
                  </span>
                  <h3 className="font-bold">{p.title}</h3>
                </div>
              ))}
              {quizzes.map((q) => (
                <div
                  key={q.id}
                  className="bg-purple-50 p-4 rounded-xl border border-purple-100"
                >
                  <span className="text-xs bg-purple-200 text-purple-800 px-2 py-1 rounded mb-2 inline-block">
                    اختبار تفاعلي
                  </span>
                  <h3 className="font-bold">{q.title}</h3>
                </div>
              ))}
              {books.length === 0 &&
                papers.length === 0 &&
                quizzes.length === 0 && (
                  <p className="text-gray-400">لا توجد مصادر</p>
                )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "assignments" && (
        <div className="space-y-4">
          <div className="flex justify-between">
            <h2 className="text-xl font-bold">الواجبات</h2>
            <Link
              href={`/dashboard/classes/${classId}/assignments/new`}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
            >
              + مهمة جديدة
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {assignments.map((a: any) => (
              <div
                key={a.id}
                className="bg-white p-4 rounded-xl border shadow-sm flex justify-between items-center"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold">{a.title}</h3>
                    {a.type === "PDF" && (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                        <FileText className="h-3 w-3" /> PDF
                      </span>
                    )}
                  </div>
                  {a.dueDate && (
                    <p className="text-sm text-gray-500">
                      تاريخ التسليم: {a.dueDate.toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {a.type === "PDF" && a.fileUrl && (
                    <a
                      href={a.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-sm font-medium"
                    >
                      تحميل الملف
                    </a>
                  )}
                  <Link
                    href={`/dashboard/classes/${classId}/assignments/${a.id}`}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium"
                  >
                    عرض التسليمات
                  </Link>
                </div>
              </div>
            ))}
            {assignments.length === 0 && (
              <p className="text-gray-400">لا توجد واجبات</p>
            )}
          </div>
        </div>
      )}

      {activeTab === "leaderboard" && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">
              لوحة ترتيب الطلاب
            </h2>
            <p className="text-gray-500 text-sm">
              يتم حساب الترتيب تلقائياً وفق المعادلة: 30% اختبارات، 30% واجبات،
              20% حضور، 20% نشاط.
            </p>
          </div>

          <LeaderboardTable rows={leaderboard} />
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">
              لوحة متابعة مستوى الطلبة
            </h2>
            <p className="text-gray-500 text-sm">
              تحليلات مبنية على الحضور، الاختبارات، الواجبات، والنشاط.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ProgressLineChart
              title="تقدم الطلاب (آخر 12 أسبوع)"
              points={progressSeries[0]?.points ?? []}
            />
            <LeaderboardBarChart
              title="مقارنة الأداء (Top 10)"
              rows={leaderboard
                .slice(0, 10)
                .map((r) => ({ name: r.name, total: r.score.total }))}
            />
          </div>

          <StudentHeatmap
            rows={leaderboard.map((r) => ({
              studentId: r.studentId,
              name: r.name,
              total: r.score.total,
            }))}
          />
        </div>
      )}

      {activeTab === "calendar" && (
        <div className="space-y-4">
          <ClassCalendar
            classId={classId}
            canCreate={
              session.user.role === "ADMIN" || session.user.role === "TEACHER"
            }
          />
        </div>
      )}
    </div>
  );
}
