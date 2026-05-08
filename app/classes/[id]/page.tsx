import { getOptionalSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { GraduationCap, ArrowRight, UserCircle2, Video, FileText, CheckCircle2, Clock } from "lucide-react";
import JoinClassForm from "./JoinClassForm";

export default async function PublicClassDetailsPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const classId = parseInt(params.id, 10);

  const cls = await prisma.class.findFirst({
    where: { id: classId, status: "PUBLISHED", deletedAt: null },
    include: {
      teacher: { select: { name: true, avatarUrl: true } },
      _count: { select: { enrollments: { where: { status: "ENROLLED" } }, recordedLessons: true, assignments: true } }
    }
  });

  if (!cls) notFound();

  const session = await getOptionalSession();
  let enrollmentStatus: string | null = null;

  if (session?.user?.role === "STUDENT") {
    const enrollment = await prisma.classEnrollment.findUnique({
      where: { classId_studentId: { classId, studentId: parseInt(session.user.id, 10) } }
    });
    enrollmentStatus = enrollment?.status || null;
  }

  return (
    <main className="min-h-screen bg-slate-50 pt-16 pb-20">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <Link href="/classes" className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-bold mb-8 transition-colors">
          <ArrowRight className="h-4 w-4" />
          العودة لكل الفصول
        </Link>
        
        <div className="bg-white rounded-[2rem] border border-gray-200 overflow-hidden shadow-sm">
          <div className="bg-gradient-to-br from-indigo-50 to-white px-8 py-10 border-b border-gray-100 relative overflow-hidden">
            <div className="absolute -left-12 -top-12 h-40 w-40 bg-indigo-100 rounded-full blur-3xl opacity-50"></div>
            
            <h1 className="text-4xl font-extrabold text-gray-950 mb-4">{cls.name}</h1>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-gray-200 shadow-sm">
                <span className="text-gray-500 text-xs">المعلم:</span>
                <span className="font-bold text-sm text-gray-900">{cls.teacher.name}</span>
              </div>
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-gray-200 shadow-sm">
                <UserCircle2 className="h-4 w-4 text-gray-400" />
                <span className="font-bold text-sm text-gray-900">{cls._count.enrollments} طالب منضم</span>
              </div>
            </div>
          </div>

          <div className="p-8">
            <h3 className="text-xl font-bold mb-4">عن هذا الفصل</h3>
            <p className="text-gray-600 leading-relaxed mb-8">
              {cls.description || "لا يوجد وصف محدد لهذا الفصل بعد. يقدم هذا الفصل تجربة تعليمية متكاملة بوجود موارد مختلفة."}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-8 sm:grid-cols-1">
              <div className="border border-gray-100 bg-gray-50 rounded-2xl p-4 flex items-center gap-4">
                <div className="bg-indigo-100 text-indigo-600 p-3 rounded-xl">
                  <Video className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">{cls._count.recordedLessons}</p>
                  <p className="text-xs text-gray-500">حصة مسجلة</p>
                </div>
              </div>
              <div className="border border-gray-100 bg-gray-50 rounded-2xl p-4 flex items-center gap-4">
                <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">{cls._count.assignments}</p>
                  <p className="text-xs text-gray-500">واجب ومهام</p>
                </div>
              </div>
            </div>

            {/* Joining Logic */}
            <div className="border-t border-gray-100 pt-8">
              {!session?.user ? (
                <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 text-center">
                  <h3 className="text-lg font-bold text-indigo-900 mb-2">سجل دخولك للانضمام</h3>
                  <p className="text-indigo-700 text-sm mb-4">يجب أن تمتلك حساب طالب في المنصة لتتمكن من الانضمام إلى هذا الفصل أو إرسال طلب انضمام.</p>
                  <Link href={`/auth/login?callbackUrl=/classes/${cls.id}`} className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-xl transition-colors">
                    تسجيل الدخول الآن
                  </Link>
                </div>
              ) : session.user.role === "TEACHER" || session.user.role === "ADMIN" ? (
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 text-center">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">نافذة مخصصة للطلاب</h3>
                  <p className="text-gray-600 text-sm mb-4">يمكنك إدارة الفصل عبر لوحة التحكم الخاصة بك.</p>
                  <Link href="/dashboard" className="inline-flex bg-gray-900 hover:bg-gray-800 text-white font-bold py-3 px-6 rounded-xl transition-colors">
                    الذهاب للوحة التحكم
                  </Link>
                </div>
              ) : (
                // Student Logged In
                <div>
                  {enrollmentStatus === "ENROLLED" ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center flex flex-col items-center">
                      <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-3" />
                      <h3 className="text-lg font-bold text-emerald-900 mb-2">لقد قمت بالانضمام مسبقاً!</h3>
                      <Link href={`/dashboard/student/classes/${cls.id}`} className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-8 rounded-xl transition-colors">
                        الذهاب لمساحتي بالفصل
                      </Link>
                    </div>
                  ) : enrollmentStatus === "PENDING" ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center flex flex-col items-center">
                      <Clock className="h-10 w-10 text-amber-500 mb-3" />
                      <h3 className="text-lg font-bold text-amber-900 mb-2">طلبك قيد المراجعة</h3>
                      <p className="text-amber-700 text-sm">تم إرسال طلب الانضمام للمعلم وهو في انتظار الموافقة والقبول.</p>
                    </div>
                  ) : (
                    <JoinClassForm classId={cls.id} requiresCode={cls.requiresCode} />
                  )}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </main>
  );
}
