import Link from "next/link";
import { revalidatePath } from "next/cache";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";
import { fetchExternalWorksheets, restoreExternalWorksheet, permanentlyDeleteExternalWorksheet } from "@/lib/external-worksheets";

import ArchiveActions from "./ArchiveActions";

type ArchivePageProps = {
  searchParams: Promise<{
    query?: string;
    page?: string;
    success?: string;
    error?: string;
  }>;
};

async function handleRestore(formData: FormData) {
  "use server";
  const id = formData.get("id") as string;
  if (id.startsWith("local-")) {
    const localId = parseInt(id.replace("local-", ""), 10);
    const { restoreSoftDeletedPaper } = await import("@/lib/papers");
    await restoreSoftDeletedPaper(localId);
  } else {
    await restoreExternalWorksheet(id);
  }
  revalidatePath("/dashboard/papers/archive");
  revalidatePath("/dashboard/papers");
}

async function handlePermanentDelete(formData: FormData) {
  "use server";
  const id = formData.get("id") as string;
  if (id.startsWith("local-")) {
    const localId = parseInt(id.replace("local-", ""), 10);
    const { prisma } = await import("@/lib/db");
    await prisma.paper.delete({ where: { id: localId } });
  } else {
    await permanentlyDeleteExternalWorksheet(id);
  }
  revalidatePath("/dashboard/papers/archive");
}

export default async function ArchivePapersPage({
  searchParams,
}: ArchivePageProps) {
  const session = await requireSession();
  const canManagePapers = isAdmin(session.user.role);
  const params = await searchParams;

  let allPapers = await fetchExternalWorksheets();
  // Only keep ARCHIVED ones
  allPapers = allPapers.filter(p => p.status === "ARCHIVED");
  
  // Fetch local deleted papers
  const { prisma } = await import("@/lib/db");
  const localPapers = await prisma.paper.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: 'desc' }
  });
  
  const formattedLocalPapers = localPapers.map(p => ({
    id: `local-${p.id}`,
    title: p.title,
    stage: p.stage,
    grade: p.grade,
    subject: p.subject,
    semester: p.semester,
    fileUrl: p.fileUrl,
    views: p.views,
    downloads: p.downloads,
    status: "ARCHIVED",
    createdAt: p.createdAt.toISOString(),
  })) as any[];

  allPapers = [...formattedLocalPapers, ...allPapers];
  
  const queryValue = params.query || "";
  if (queryValue) {
    const q = queryValue.toLowerCase();
    allPapers = allPapers.filter(p => 
      p.title.toLowerCase().includes(q) || 
      p.subject.toLowerCase().includes(q) || 
      p.stage.toLowerCase().includes(q)
    );
  }

  const successMessage = params.success ? "تمت العملية بنجاح." : "";

  return (
    <main className="w-full space-y-5">
      <RouteFeedbackToast
        successMessage={successMessage}
        errorMessage={params.error}
      />

      <header className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-zinc-50 to-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">أرشيف أوراق العمل</h1>
            <p className="mt-1 text-sm text-zinc-600">
              أوراق العمل المحذوفة والتي يمكن استرجاعها أو حذفها نهائياً.
            </p>
          </div>

          <Link
            href="/dashboard/papers"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            العودة للإدارة
          </Link>
        </div>
      </header>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead>
              <tr className="border-b bg-zinc-50 text-right text-sm text-zinc-700">
                <th className="px-4 py-3 font-semibold">العنوان</th>
                <th className="px-4 py-3 font-semibold">المادة</th>
                <th className="px-4 py-3 font-semibold">المرحلة</th>
                <th className="px-4 py-3 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {allPapers.map((paper) => (
                <tr
                  key={paper.id}
                  className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none hover:bg-zinc-50/70"
                >
                  <td className="px-4 py-3 font-semibold text-zinc-900">
                    {paper.title}
                  </td>
                  <td className="px-4 py-3">{paper.subject}</td>
                  <td className="px-4 py-3">{paper.stage}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {canManagePapers && (
                        <ArchiveActions 
                          paperId={paper.id} 
                          onRestore={handleRestore as any} 
                          onPermanentDelete={handlePermanentDelete as any} 
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!allPapers.length && (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-bold text-zinc-900">الأرشيف فارغ</h2>
            <p className="mt-2 text-sm text-zinc-600">لا توجد أوراق عمل في الأرشيف حالياً.</p>
          </div>
        )}
      </div>
    </main>
  );
}
