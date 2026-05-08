import Link from "next/link";

import { requireSession } from "@/lib/auth-guards";
import { getDashboardDisplayName, isAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/db";

import DashboardSidebar from "./_components/DashboardSidebar";
import TeacherRequestsPopup from "./_components/TeacherRequestsPopup";

export default async function DashboardGroupLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireSession();
  const displayName = getDashboardDisplayName(
    session.user.name,
    session.user.role,
  );

  let pendingTeachersCount = 0;
  if (isAdmin(session.user.role)) {
    pendingTeachersCount = await prisma.user.count({
      where: {
        role: "TEACHER",
        pendingApproval: true,
        deletedAt: null,
      },
    });
  }

  return (
    <section className="w-full min-h-[70vh] py-8 md:py-4">
      <div className="w-full max-w-7xl mx-auto px-6 md:px-3 space-y-5 md:space-y-4">
        <header className="dashboard-fade-up overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-r from-blue-100 via-slate-50 to-indigo-50 shadow-sm">
          <div className="flex items-start justify-between gap-4 p-6 md:flex-col md:items-stretch md:p-4">
            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold text-zinc-900 md:text-2xl">
                حياك الله يا {displayName}
              </h1>
            </div>

            <Link
              href="/profile-settings"
              className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              إعدادات الحساب
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-[260px_1fr] gap-5 md:grid-cols-1 md:gap-3">
          <DashboardSidebar 
            role={String(session.user.role ?? "STUDENT")} 
            pendingTeachersCount={pendingTeachersCount}
          />

          <div className="dashboard-fade-up dashboard-stagger-1 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm md:p-4">
            {children}
          </div>
        </div>
      </div>
      
      {isAdmin(session.user.role) && (
        <TeacherRequestsPopup pendingCount={pendingTeachersCount} />
      )}
    </section>
  );
}
