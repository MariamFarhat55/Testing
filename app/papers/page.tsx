import Link from "next/link";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import WorksheetsClient from "./WorksheetsClient";
import GradePromptPopup from "./GradePromptPopup";

type PapersPageProps = {
  searchParams: Promise<{
    stage?: string;
    grade?: string;
    subject?: string;
    semester?: string;
    classId?: string;
    query?: string;
    error?: string;
  }>;
};

const STAGES_CONFIG = [
  {
    id: "primary",
    label: "المرحلة الابتدائية",
    grades: [
      { id: "1", label: "اول ابتدائي" },
      { id: "2", label: "ثاني ابتدائي" },
      { id: "3", label: "ثالث ابتدائي" },
      { id: "4", label: "رابع ابتدائي" },
      { id: "5", label: "خامس ابتدائي" },
      { id: "6", label: "سادس ابتدائي" },
    ],
  },
  {
    id: "middle",
    label: "المرحلة المتوسطة",
    grades: [
      { id: "1", label: "اول متوسط" },
      { id: "2", label: "ثاني متوسط" },
      { id: "3", label: "ثالث متوسط" },
    ],
  },
  {
    id: "secondary",
    label: "المرحلة الثانوية",
    grades: [
      { id: "1", label: "اول ثانوي" },
      { id: "2", label: "ثاني ثانوي" },
      { id: "3", label: "ثالث ثانوي" },
    ],
  },
];

export default async function PapersPage({ searchParams }: PapersPageProps) {
  const params = await searchParams;

  const selectedStageConfig = STAGES_CONFIG.find((s) => s.id === params.stage);
  const selectedGradeConfig = selectedStageConfig?.grades.find((g) => g.id === params.grade);

  const dbStage = selectedStageConfig?.label;
  const dbGrade = selectedGradeConfig?.label;

  const isGradeSelected = !!(dbStage && dbGrade);

  let localPapers: any[] = [];
  if (isGradeSelected) {
    const { prisma } = await import("@/lib/db");
    localPapers = await prisma.paper.findMany({
      where: {
        stage: dbStage,
        grade: dbGrade,
        status: "PUBLISHED",
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        stage: true,
        grade: true,
        subject: true,
        semester: true,
        fileUrl: true,
        views: true,
        downloads: true,
        classId: true,
      }
    });
  }

  return (
    <main className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
      <RouteFeedbackToast errorMessage={params.error} />

      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-[32px] border border-zinc-200/70 bg-[linear-gradient(135deg,_rgba(239,246,255,0.94),_rgba(255,255,255,0.98)_45%,_rgba(255,251,235,0.96))] p-6 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex items-start justify-between gap-4 md:flex-col md:items-start">
            <div>
              <span className="inline-flex rounded-full border border-sky-200 bg-white/85 px-3 py-1 text-xs font-bold text-sky-700">
                أوراق PDF منظمة للطلاب
              </span>
              <h1 className="mt-3 text-4xl font-black text-zinc-950 md:text-3xl">
                قسم أوراق العمل
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-zinc-700 md:text-xs md:leading-6">
                ابدأ من الصف، ثم اختر الفصل والمادة للوصول إلى أوراق المراجعة
                والملفات التعليمية بسرعة داخل القارئ المباشر.
              </p>
            </div>
          </div>
        </header>

        <section className="space-y-6">
          {STAGES_CONFIG.map((stage) => (
            <div key={stage.id} className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-sm md:rounded-2xl md:p-4">
              <h2 className="mb-4 text-xl font-black text-zinc-900 md:text-lg">
                {stage.label}
              </h2>
              <div className="flex flex-wrap gap-2 md:overflow-x-auto md:flex-nowrap md:pb-2 scrollbar-hide">
                {stage.grades.map((grade) => {
                  const isActive = params.stage === stage.id && params.grade === grade.id;
                  return (
                    <Link
                      key={grade.id}
                      href={`/papers?stage=${stage.id}&grade=${grade.id}`}
                      className={`whitespace-nowrap rounded-2xl border px-4 py-2.5 text-sm font-bold transition-all ${
                        isActive
                          ? "border-sky-600 bg-sky-600 text-white shadow-md hover:bg-sky-700"
                          : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-sky-200 hover:bg-white"
                      }`}
                    >
                      {grade.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
        
        {isGradeSelected ? (
          <WorksheetsClient params={params as any} dbStage={dbStage} dbGrade={dbGrade} localPapers={localPapers} />
        ) : (
          <div className="py-12 text-center min-h-[50vh] flex flex-col items-center justify-center">
            <GradePromptPopup />
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 opacity-50">
              <span className="text-2xl">📚</span>
            </div>
            <h3 className="text-lg font-bold text-zinc-900 opacity-50">يرجى اختيار الصف الدراسي</h3>
            <p className="mt-2 text-sm text-zinc-500 opacity-50">
              اختر الصف من المراحل أعلاه لعرض أوراق العمل المتاحة له.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

