import { requireAdminSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { CheckCircle2, XCircle, Mail, BookOpen, Phone, Calendar } from "lucide-react";

import { approveTeacherAction, rejectTeacherAction } from "./actions";

type TeachersPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

export default async function PendingTeachersPage({
  searchParams,
}: TeachersPageProps) {
  await requireAdminSession();

  const query = await searchParams;

  const pendingTeachers = await prisma.user.findMany({
    where: {
      role: "TEACHER",
      pendingApproval: true,
      deletedAt: null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      teacherSubject: true,
      whatsappNumber: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <main className="w-full space-y-6">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-zinc-900">
          طلبات تسجيل المعلمين
        </h1>
        <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
          المعلمون الذين سجّلوا حسابات جديدة وينتظرون مراجعتك والموافقة قبل أن يتمكنوا من الدخول للمنصة.
        </p>
      </section>

      {query.success === "approved" && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <CheckCircle2 className="h-5 w-5" />
          <p className="text-sm font-medium">تمت الموافقة على حساب المعلم بنجاح.</p>
        </div>
      )}

      {query.success === "rejected" && (
        <div className="flex items-center gap-3 rounded-xl border border-zinc-300 bg-zinc-50 p-4 text-zinc-800">
          <XCircle className="h-5 w-5" />
          <p className="text-sm font-medium">تم رفض الطلب وحذف الحساب.</p>
        </div>
      )}

      {query.error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <XCircle className="h-5 w-5 text-red-500" />
          <p className="text-sm font-medium">{query.error}</p>
        </div>
      )}

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        {!pendingTeachers.length ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <CheckCircle2 className="mb-4 h-12 w-12 text-zinc-300" />
            <h3 className="text-lg font-semibold text-zinc-900">لا توجد طلبات تسجيل معلمين حالية</h3>
            <p className="mt-2 max-w-sm text-sm text-zinc-500 leading-relaxed">
              جميع طلبات التسجيل السابقة تمت مراجعتها، سيتم إعلامك فور وجود طلبات جديدة.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {pendingTeachers.map((teacher) => (
              <div
                key={teacher.id}
                className="flex flex-col gap-5 rounded-2xl border border-zinc-100 bg-zinc-50/50 p-5 shadow-sm transition hover:border-zinc-200 hover:bg-white md:flex-row md:items-center md:justify-between"
              >
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-zinc-900">{teacher.name}</h3>
                    <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-3">
                      <div className="flex items-center gap-2 text-sm text-zinc-600">
                        <Mail className="h-4 w-4 text-zinc-400" />
                        <span dir="ltr">{teacher.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-600">
                        <Phone className="h-4 w-4 text-zinc-400" />
                        <span dir="ltr">{teacher.whatsappNumber || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-600">
                        <BookOpen className="h-4 w-4 text-zinc-400" />
                        <span>{teacher.teacherSubject || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-zinc-600">
                        <Calendar className="h-4 w-4 text-zinc-400" />
                        <span>
                          {new Intl.DateTimeFormat("ar-EG", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(teacher.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-row items-center gap-3 pt-4 border-t border-zinc-100 md:border-t-0 md:pt-0">
                  <form action={approveTeacherAction} className="w-full md:w-auto">
                    <input type="hidden" name="userId" value={teacher.id} />
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 active:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      قبول الطلب
                    </button>
                  </form>
                  <form action={rejectTeacherAction} className="w-full md:w-auto">
                    <input type="hidden" name="userId" value={teacher.id} />
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-red-100 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 hover:border-red-200 active:bg-red-100"
                    >
                      <XCircle className="h-4 w-4" />
                      رفض
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
