import Link from "next/link";
import { Trash2, Loader2 } from "lucide-react";
import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireAdminSession } from "@/lib/auth-guards";
import { listBookTaxonomyManagementOptions } from "@/lib/book-taxonomy";
import { TaxonomyCard } from "./_components/TaxonomyCard";
import { addBookSubjectAction, deleteBookSubjectAction } from "../actions";

type BookOptionsPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

const SUCCESS_MESSAGES: Record<string, string> = {
  stage: "تمت إضافة المرحلة بنجاح.",
  grade: "تمت إضافة الصف بنجاح.",
  subject: "تمت إضافة المادة بنجاح.",
  semester: "تمت إضافة الفصل بنجاح.",
  stage_deleted: "تم حذف المرحلة بنجاح.",
  grade_deleted: "تم حذف الصف بنجاح.",
  subject_deleted: "تم حذف المادة بنجاح.",
  semester_deleted: "تم حذف الفصل بنجاح.",
};

export default async function DashboardBookOptionsPage({
  searchParams,
}: BookOptionsPageProps) {
  await requireAdminSession();

  const [options, params] = await Promise.all([
    listBookTaxonomyManagementOptions(),
    searchParams,
  ]);

  const successMessage = params.success ? SUCCESS_MESSAGES[params.success] : "";

  return (
    <main className="w-full space-y-5">
      <RouteFeedbackToast
        successMessage={successMessage}
        errorMessage={params.error}
      />

      <div className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-zinc-50 to-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">
              إدارة الصفوف
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              أضف المراحل والصفوف والمواد والفصول المتاحة من نماذج إضافة الكتب.
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              href="/dashboard/books"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              قائمة الكتب
            </Link>
            <Link
              href="/dashboard/books/new"
              className="rounded-lg bg-accennt px-3 py-2 text-sm font-semibold text-white hover:bg-accennt/90"
            >
              إضافة كتاب
            </Link>
          </div>
        </div>
      </div>

      {successMessage ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {successMessage}
        </div>
      ) : null}

      {params.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid grid-cols-2 lg:grid-cols-1 gap-6">
        <TaxonomyCard
          title="المراحل الدراسية"
          items={options.stages}
          emptyLabel="لا توجد مراحل حالياً."
          isStatic
        />
        <TaxonomyCard
          title="الصفوف الدراسية"
          items={options.grades}
          emptyLabel="لا توجد صفوف حالياً."
          isStatic
        />
        <TaxonomyCard
          title="المواد الدراسية"
          items={options.subjects}
          formAction={addBookSubjectAction}
          deleteAction={deleteBookSubjectAction}
          placeholder="مثال: الرياضيات"
          emptyLabel="لا توجد مواد حالياً."
          buttonLabel="إضافة مادة جديدة"
        />
        <TaxonomyCard
          title="الفصول الدراسية"
          items={options.semesters}
          emptyLabel="لا توجد فصول حالياً."
          isStatic
        />
      </div>
    </main>
  );
}
