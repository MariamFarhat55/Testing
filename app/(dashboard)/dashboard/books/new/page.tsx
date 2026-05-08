import BookForm from "../_components/BookForm";
import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";
import { createBookAction } from "../actions";
import { listBookTaxonomyOptions } from "@/lib/book-taxonomy";
import { listClassOptions } from "@/lib/classes";

type NewBookPageProps = {
  searchParams: Promise<{ error?: string; classId?: string }>;
};

export default async function NewBookPage({ searchParams }: NewBookPageProps) {
  const session = await requireTeacherOrAdminSession();
  const canControlStatus = isAdmin(session.user.role);

  const isTeacher = session.user.role === "TEACHER";

  const [options, classOptions, params] = await Promise.all([
    listBookTaxonomyOptions(),
    listClassOptions(
  isTeacher ? { teacherId: Number(session.user.id) } : undefined
),
    searchParams,
  ]);

  return (
    <>
      <RouteFeedbackToast errorMessage={params.error} />
      <BookForm
        title="إضافة كتاب جديد"
        action={createBookAction}
        submitLabel="حفظ الكتاب"
        stageOptions={options.stages}
        gradeOptions={options.grades}
        subjectOptions={options.subjects}
        semesterOptions={options.semesters}
        errorMessage={params.error}
        requirePdfUpload
        canControlStatus={canControlStatus}
        defaultClassId={params.classId ? parseInt(params.classId, 10) : undefined}
        classesOptions={classOptions}
      />
    </>
  );
}
