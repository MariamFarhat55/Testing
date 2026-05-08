import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";
import { listClassOptions } from "@/lib/classes";
import { fetchExternalTaxonomy } from "@/lib/external-worksheets";

import { createPaperAction } from "../actions";
import PaperForm from "../_components/PaperForm";

type NewPaperPageProps = {
  searchParams: Promise<{ error?: string; classId?: string }>;
};

export default async function NewPaperPage({
  searchParams,
}: NewPaperPageProps) {
  const session = await requireTeacherOrAdminSession();
  const canControlStatus = isAdmin(session.user.role);
  const isTeacher = session.user.role === "TEACHER";

  const [taxonomy, classOptions, params] = await Promise.all([
    fetchExternalTaxonomy(),
    listClassOptions(
      isTeacher ? { teacherId: Number(session.user.id) } : undefined
    ),
    searchParams,
  ]);

  const subjectSet = new Set<string>();
  for (const gradeMap of Object.values(taxonomy.subjects)) {
    for (const subjectList of Object.values(gradeMap)) {
      for (const s of subjectList) subjectSet.add(s);
    }
  }
  const subjects = Array.from(subjectSet).sort((a, b) => a.localeCompare(b, "ar"));

  return (
    <>
      <RouteFeedbackToast errorMessage={params.error} />
      <PaperForm
        title="إضافة ورقة جديدة"
        action={createPaperAction}
        submitLabel="حفظ الورقة"
        subjectOptions={subjects}
        semesterOptions={["الفصل الدراسي الأول", "الفصل الدراسي الثاني"]}
        errorMessage={params.error}
        requirePdfUpload
        canControlStatus={canControlStatus}
        defaultClassId={params.classId ? parseInt(params.classId, 10) : undefined}
        classesOptions={classOptions}
      />
    </>
  );
}
