import { notFound } from "next/navigation";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireAdminSession } from "@/lib/auth-guards";
import { listBookTaxonomyOptions } from "@/lib/book-taxonomy";
import { getBookById } from "@/lib/books";
import { listClassOptions } from "@/lib/classes";

import BookForm from "../../_components/BookForm";
import { updateBookAction } from "../../actions";

type EditBookPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function EditBookPage({
  params,
  searchParams,
}: EditBookPageProps) {
  await requireAdminSession();

  const { id } = await params;
  const bookId = Number(id);

  if (!Number.isInteger(bookId) || bookId <= 0) {
    notFound();
  }

  const [book, options, classOptions, qs] = await Promise.all([
    getBookById(bookId),
    listBookTaxonomyOptions(),
    listClassOptions(), // Admin can see all
    searchParams,
  ]);

  if (!book) {
    notFound();
  }

  return (
    <>
      <RouteFeedbackToast errorMessage={qs.error} />
      <BookForm
        title="تعديل الكتاب"
        action={updateBookAction}
        submitLabel="تحديث الكتاب"
        defaultValues={book}
        bookId={book.id}
        stageOptions={options.stages}
        gradeOptions={options.grades}
        subjectOptions={options.subjects}
        semesterOptions={options.semesters}
        errorMessage={qs.error}
        classesOptions={classOptions}
      />
    </>
  );
}
