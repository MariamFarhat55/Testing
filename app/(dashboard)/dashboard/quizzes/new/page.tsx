import { requireSession } from "@/lib/auth-guards";
import { listClassOptions } from "@/lib/classes";
import { isAdmin, isTeacher } from "@/lib/permissions";
import { listBookTaxonomyOptions } from "@/lib/book-taxonomy";

import QuizForm from "../_components/QuizForm";
import { createQuizAction } from "../actions";

type NewQuizPageProps = {
  searchParams: Promise<{ error?: string; classId?: string; type?: string }>;
};

export default async function NewQuizPage({ searchParams }: NewQuizPageProps) {
  const session = await requireSession();
  const params = await searchParams;

  const [allClasses, options] = await Promise.all([
    listClassOptions(
      isTeacher(session.user.role)
        ? { teacherId: Number(session.user.id) }
        : undefined,
    ),
    listBookTaxonomyOptions(),
  ]);

  return (
    <QuizForm
      title={params.type === "pdf" ? "إضافة اختبار PDF جديد" : "إضافة اختبار جديد"}
      action={createQuizAction}
      submitLabel="حفظ الاختبار"
      errorMessage={params.error}
      canControlStatus={isAdmin(session.user.role)}
      defaultClassId={params.classId ? parseInt(params.classId, 10) : undefined}
      allClasses={allClasses}
      stageOptions={options.stages}
      gradeOptions={options.grades}
      subjectOptions={options.subjects}
      semesterOptions={options.semesters}
      isPdfMode={params.type === "pdf"}
    />
  );
}
