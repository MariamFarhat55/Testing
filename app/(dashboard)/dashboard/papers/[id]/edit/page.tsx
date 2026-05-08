import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireAdminSession } from "@/lib/auth-guards";
import { listClassOptions } from "@/lib/classes";
import { fetchExternalTaxonomy, getExternalWorksheetById, updateExternalWorksheet } from "@/lib/external-worksheets";

import PaperForm from "../../_components/PaperForm";

type EditPaperPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

async function handleUpdateAction(formData: FormData) {
  "use server";
  const id = formData.get("id") as string;
  
  if (id.startsWith("local-") || /^\d+$/.test(id)) {
    const { updatePaperAction } = await import("../../actions");
    return updatePaperAction(formData);
  }

  const title = formData.get("title") as string;
  const subject = formData.get("subject") as string;
  const semester = formData.get("semester") as string;
  const classIdStr = formData.get("classId") as string;
  const assignToAllClasses = formData.get("assignToAllClasses") === "true";
  const fileUrl = formData.get("existingFileUrl") as string; // since we aren't uploading to external API
  const status = formData.get("status") as "PUBLISHED" | "HIDDEN";

  let grade = "غير محدد";
  let stage = "غير محدد";

  if (!assignToAllClasses && classIdStr) {
    const { prisma } = await import("@/lib/db");
    const classId = parseInt(classIdStr, 10);
    const cls = await prisma.class.findFirst({
      where: { id: classId },
      select: { name: true }
    });
    if (cls) {
      grade = cls.name;
      stage = cls.name;
    }
  }

  await updateExternalWorksheet(id, {
    title,
    subject,
    stage,
    grade,
    semester,
    fileUrl,
    status
  });

  revalidatePath("/dashboard/papers");
  redirect("/dashboard/papers?success=updated");
}

export default async function EditPaperPage({
  params,
  searchParams,
}: EditPaperPageProps) {
  await requireAdminSession();

  const { id } = await params;

  if (!id) {
    notFound();
  }

  let paper: any = null;
  const isLocal = id.startsWith("local-") || /^\d+$/.test(id);

  if (isLocal) {
    const localId = parseInt(id.replace("local-", ""), 10);
    const { prisma } = await import("@/lib/db");
    const localPaper = await prisma.paper.findFirst({
      where: { id: localId, deletedAt: null }
    });
    if (localPaper) {
      paper = {
        ...localPaper,
        id: String(localPaper.id),
        status: localPaper.status === "DRAFT" ? "HIDDEN" : localPaper.status
      };
    }
  } else {
    paper = await getExternalWorksheetById(id);
  }

  const [taxonomy, classOptions, qs] = await Promise.all([
    fetchExternalTaxonomy(),
    listClassOptions(),
    searchParams,
  ]);

  if (!paper) {
    notFound();
  }

  const subjectSet = new Set<string>();
  for (const gradeMap of Object.values(taxonomy.subjects)) {
    for (const subjectList of Object.values(gradeMap)) {
      for (const s of subjectList) subjectSet.add(s);
    }
  }
  const subjects = Array.from(subjectSet).sort((a, b) => a.localeCompare(b, "ar"));

  const matchedClass = classOptions.find(c => c.name === paper.grade);
  const defaultClassId = isLocal ? paper.classId : (matchedClass ? matchedClass.id : undefined);

  return (
    <>
      <RouteFeedbackToast errorMessage={qs.error} />
      <PaperForm
        title="تعديل الورقة"
        action={handleUpdateAction as any}
        submitLabel="تحديث الورقة"
        defaultValues={{...paper, status: paper.status as any}}
        paperId={paper.id}
        subjectOptions={subjects}
        semesterOptions={["الفصل الدراسي الأول", "الفصل الدراسي الثاني"]}
        errorMessage={qs.error}
        classesOptions={classOptions}
        defaultClassId={defaultClassId}
        requirePdfUpload={false}
      />
    </>
  );
}
