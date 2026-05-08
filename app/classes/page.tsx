import Link from "next/link";
import { redirect } from "next/navigation";
import { Users, GraduationCap, ArrowUpRight, BookLock } from "lucide-react";

import { requireSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import ClassJoinButton from "./_components/ClassJoinButton";

export const dynamic = "force-dynamic";

// ─── helpers ────────────────────────────────────────────────────────────────

async function fetchAdminClasses() {
  return prisma.class.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: {
      teacher: { select: { name: true, avatarUrl: true } },
      _count: { select: { enrollments: { where: { status: "ENROLLED" } } } },
    },
  });
}

async function fetchStudentClasses(studentId: number) {
  return prisma.class.findMany({
    where: {
      deletedAt: null,
      status: "PUBLISHED",
    },
    include: {
      teacher: { select: { name: true, avatarUrl: true } },
      _count: { select: { enrollments: { where: { status: "ENROLLED" } } } },
      enrollments: {
        where: { studentId },
        select: { status: true }
      }
    },
    orderBy: { createdAt: "desc" },
  });
}

// ─── types ───────────────────────────────────────────────────────────────────

type ClassRow = Awaited<ReturnType<typeof fetchAdminClasses>>[number];

// ─── sub-component ───────────────────────────────────────────────────────────

function ClassCard({ cls, role }: { cls: ClassRow, role: string }) {
  const isStudent = role === "STUDENT";
  // @ts-ignore
  const enrollmentStatus = cls.enrollments?.[0]?.status;

  return (
    <div
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all hover:border-indigo-200 hover:shadow-md"
    >
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <span className="whitespace-nowrap rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            {cls.requiresCode ? "مغلق (بكود)" : "مفتوح للانضمام"}
          </span>
          <ArrowUpRight className="h-5 w-5 shrink-0 text-gray-300 transition-colors group-hover:text-indigo-600" />
        </div>

        <Link href={`/classes/${cls.id}`} className="hover:underline">
          <h2 className="mb-2 text-xl font-bold text-gray-900 transition-colors group-hover:text-indigo-700">
            {cls.name}
          </h2>
        </Link>

        {cls.description && (
          <p className="mb-4 flex-1 line-clamp-2 text-sm leading-relaxed text-gray-500">
            {cls.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100">
              {cls.teacher.avatarUrl ? (
                <img
                  src={cls.teacher.avatarUrl}
                  alt={cls.teacher.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs font-bold text-gray-500">
                  {cls.teacher.name.charAt(0)}
                </span>
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500">المعلم</p>
              <p className="text-sm font-bold text-gray-900">
                {cls.teacher.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-gray-100 bg-gray-50 px-2 py-1.5 text-xs font-medium text-gray-500">
            <Users className="h-3.5 w-3.5" />
            {cls._count.enrollments}
          </div>
        </div>
        <div className="mt-4">
          {isStudent ? (
            <ClassJoinButton classId={cls.id} status={enrollmentStatus} requiresCode={cls.requiresCode} />
          ) : (
            <Link href={`/classes/${cls.id}`} className="block w-full text-center bg-indigo-50 text-indigo-700 py-2 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-colors">
              إدارة الفصل
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── page ────────────────────────────────────────────────────────────────────

export default async function ClassesPage() {
  // Redirect unauthenticated users → login
  const session = await requireSession();

  const role = session.user.role;

  // Only admin and student are allowed here
  if (role !== "ADMIN" && role !== "STUDENT") {
    redirect("/");
  }

  const studentId =
    role === "STUDENT" ? parseInt(session.user.id, 10) : null;

  const classes = isAdmin(role)
    ? await fetchAdminClasses()
    : await fetchStudentClasses(studentId!);

  const isAdminUser = isAdmin(role);

  return (
    <main className="min-h-screen bg-slate-50 pt-20 w-full">
      {/* ── Header ── */}
      <div className="border-b border-gray-200 bg-white px-6 py-12">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-sm font-bold text-indigo-700">
            <GraduationCap className="h-4 w-4" />
            {isAdminUser ? "جميع الفصول الدراسية" : "فصولي الدراسية"}
          </div>

          <h1 className="text-4xl font-black text-gray-950 md:text-3xl">
            {isAdminUser
              ? "إدارة الفصول الدراسية"
              : "الفصول التي أنت مسجّل فيها"}
          </h1>

          <p className="max-w-2xl text-lg text-gray-600">
            {isAdminUser
              ? "عرض شامل لجميع الفصول في المنصة مع إمكانية الإدارة والمتابعة."
              : "تابع فصولك، شاهد الحصص المسجلة، وسلّم الواجبات من مكان واحد."}
          </p>
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="mx-auto max-w-7xl px-6 py-12">
        {classes.length > 0 ? (
          <div className="grid grid-cols-3 gap-6 md:grid-cols-2 sm:grid-cols-1">
            {classes.map((cls) => (
              <ClassCard key={cls.id} cls={cls} role={role} />
            ))}
          </div>
        ) : (
          /* ── Empty state ── */
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-200 bg-white py-24 text-center">
            <BookLock className="mb-4 h-12 w-12 text-gray-300" />
            <h2 className="text-lg font-bold text-gray-700">
              {isAdminUser
                ? "لا توجد فصول دراسية بعد"
                : "لست مسجلاً في أي فصل حتى الآن"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-gray-500">
              {isAdminUser
                ? "أنشئ أول فصل دراسي من لوحة التحكم وابدأ في إضافة الطلاب."
                : "تواصل مع معلمك للحصول على كود الانضمام أو رابط الفصل."}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
