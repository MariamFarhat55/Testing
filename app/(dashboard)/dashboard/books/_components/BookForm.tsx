"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type BookFormDefaults = {
  title: string;
  subject: string;
  stage: string;
  grade: string;
  semester: string;
  fileUrl: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  classId?: number | null;
};

type ClassOption = { id: number; name: string };
import { formatGradeName } from "@/lib/utils";

type BookFormProps = {
  title: string;
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  defaultValues?: Partial<BookFormDefaults>;
  bookId?: number;
  stageOptions: string[];
  gradeOptions: string[];
  subjectOptions: string[];
  semesterOptions: string[];
  errorMessage?: string;
  requirePdfUpload?: boolean;
  canControlStatus?: boolean;
  defaultClassId?: number;
  classesOptions: ClassOption[];
};

export default function BookForm({
  title,
  action,
  submitLabel,
  defaultValues,
  bookId,
  stageOptions,
  gradeOptions,
  subjectOptions,
  semesterOptions,
  errorMessage,
  requirePdfUpload = false,
  canControlStatus = true,
  defaultClassId,
  classesOptions,
}: BookFormProps) {
  const [assignToAll, setAssignToAll] = useState(
    bookId ? defaultValues?.classId === null : false
  );

  return (
    <main className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-4 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-zinc-900 md:text-xl">
            {title}
          </h1>
          <p className="text-sm text-zinc-600">
            املأ البيانات التالية بدقة ليظهر الكتاب بشكل صحيح للطلاب.
          </p>
        </div>

        {errorMessage ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errorMessage}
          </div>
        ) : null}

        <form action={action} className="grid grid-cols-2 md:grid-cols-1 gap-4">
          {bookId ? <input type="hidden" name="id" value={bookId} /> : null}
          <input
            type="hidden"
            name="existingFileUrl"
            value={defaultValues?.fileUrl || ""}
          />

          <div className="col-span-2 md:col-span-1 flex flex-col gap-2 transition-all duration-300 hover:translate-x-1">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-zinc-700" htmlFor="classId">
                الفصل الدراسي / القسم
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-600 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  name="assignToAllClasses"
                  value="true"
                  checked={assignToAll}
                  onChange={(e) => setAssignToAll(e.target.checked)}
                  className="rounded border-zinc-300 text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                تعيين لجميع الفصول
              </label>
            </div>
            <select
              id="classId"
              name="classId"
              defaultValue={defaultClassId?.toString() || defaultValues?.classId?.toString() || ""}
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm disabled:bg-zinc-100 disabled:text-zinc-400 disabled:cursor-not-allowed"
              required={!assignToAll}
              disabled={assignToAll}
            >
              <option value="" disabled>
                {classesOptions.length > 0 ? "اختر الفصل / القسم" : "أضف فصلاً أولاً"}
              </option>
              {classesOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <Field
            name="title"
            label="عنوان الكتاب"
            defaultValue={defaultValues?.title || ""}
          />
          <SelectField
            name="subject"
            label="المادة"
            defaultValue={defaultValues?.subject || ""}
            options={subjectOptions}
          />
          <SelectField
            name="stage"
            label="المرحلة"
            defaultValue={defaultValues?.stage || ""}
            options={stageOptions}
          />
          <SelectField
            name="grade"
            label="الصف"
            defaultValue={defaultValues?.grade || ""}
            options={gradeOptions}
          />
          <SelectField
            name="semester"
            label="الفصل"
            defaultValue={defaultValues?.semester || ""}
            options={semesterOptions}
          />
          <PdfField
            required={requirePdfUpload}
            currentFile={defaultValues?.fileUrl || ""}
          />

          {canControlStatus ? (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold" htmlFor="status">
                الحالة
              </label>
              <select
                id="status"
                name="status"
                defaultValue={defaultValues?.status || "DRAFT"}
                className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
              >
                <option value="DRAFT">مسودة</option>
                <option value="PUBLISHED">منشور</option>
                <option value="ARCHIVED">مؤرشف</option>
              </select>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              سيتم حفظ الكتاب كمسودة بانتظار موافقة الإدارة على النشر.
            </div>
          )}

          <div className="col-span-2 md:col-span-1 flex flex-wrap gap-3 pt-2">
            <SubmitButton label={submitLabel} />
            {canControlStatus ? (
              <Button variant="outline" asChild className="h-11">
                <Link href="/dashboard/books/options">إدارة الصفوف</Link>
              </Button>
            ) : null}
            <Button variant="outline" asChild className="h-11">
              <Link href="/dashboard/books">إلغاء</Link>
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      className="h-11 bg-accennt hover:bg-accennt/90 min-w-[100px]"
      loading={pending}
    >
      {label}
    </Button>
  );
}

type FieldProps = {
  name: string;
  label: string;
  defaultValue: string;
  dir?: "rtl" | "ltr";
};

function Field({ name, label, defaultValue, dir = "rtl" }: FieldProps) {
  return (
    <div className="flex flex-col gap-2 transition-all duration-300 hover:translate-x-1">
      <label className="text-sm font-semibold text-zinc-700" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        required
        dir={dir}
      />
    </div>
  );
}

type PdfFieldProps = {
  required: boolean;
  currentFile: string;
};

function PdfField({ required, currentFile }: PdfFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-zinc-700" htmlFor="pdfFile">
        ملف الكتاب (PDF)
      </label>
      <input
        id="pdfFile"
        name="pdfFile"
        type="file"
        accept="application/pdf,.pdf"
        required={required}
        className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm file:ml-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-zinc-700 hover:file:bg-zinc-200"
      />

      {currentFile ? (
        <p
          className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600"
          dir="ltr"
        >
          الملف الحالي: {currentFile}
        </p>
      ) : (
        <p className="text-xs text-zinc-500">
          يقبل ملفات PDF فقط وبحد أقصى 25MB.
        </p>
      )}
    </div>
  );
}

type SelectFieldProps = {
  name: string;
  label: string;
  defaultValue: string;
  options: string[];
};

function SelectField({ name, label, defaultValue, options }: SelectFieldProps) {
  const hasOptions = options.length > 0;

  return (
    <div className="flex flex-col gap-2 transition-all duration-300 hover:translate-x-1">
      <label className="text-sm font-semibold text-zinc-700" htmlFor={name}>
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        required
      >
        <option value="" disabled>
          {hasOptions ? `اختر ${label}` : `أضف ${label} أولاً`}
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {name === "grade" ? formatGradeName(option) : option}
          </option>
        ))}
      </select>
    </div>
  );
}
