import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";

import ExternalBooksManager, { ManagedBook } from "./_components/ExternalBooksManager";
import { listAllDashboardBooks } from "@/lib/books";

type DashboardBooksPageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

const SUCCESS_MESSAGES: Record<string, string> = {
  created: "تمت إضافة الكتاب بنجاح.",
  updated: "تم تحديث الكتاب بنجاح.",
  archived: "تمت أرشفة الكتاب بنجاح.",
  status: "تم تحديث حالة النشر بنجاح.",
};

export default async function DashboardBooksPage({
  searchParams,
}: DashboardBooksPageProps) {
  const session = await requireSession();
  const params = await searchParams;

  const localBooksRaw = await listAllDashboardBooks();
  const localBooks: ManagedBook[] = localBooksRaw.map((b) => ({
    id: String(b.id),
    title: b.title,
    subject: b.subject,
    stage: b.stage,
    grade: b.grade,
    semester: b.semester,
    fileUrl: b.fileUrl,
    status: b.status,
    views: b.views,
    downloads: b.downloads,
    isLocal: true,
  }));

  const canManage =
    isAdmin(session.user.role) || session.user.role === "TEACHER";

  const successMessage = params.success ? SUCCESS_MESSAGES[params.success] : "";

  return (
    <main className="w-full space-y-5" dir="rtl">
      <RouteFeedbackToast
        successMessage={successMessage}
        errorMessage={params.error}
      />

      <ExternalBooksManager canManage={canManage} isAdmin={isAdmin(session.user.role)} localBooks={localBooks} />
    </main>
  );
}
