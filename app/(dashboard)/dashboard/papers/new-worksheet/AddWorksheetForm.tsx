"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

type ClassOption = { id: number; name: string };

type AddWorksheetFormProps = {
  classes: ClassOption[];
  subjects: string[];
  errorMessage?: string;
  action: (formData: FormData) => Promise<void>;
};

const SEMESTERS = [
  "الفصل الدراسي الأول",
  "الفصل الدراسي الثاني",
];

export default function AddWorksheetForm({
  classes,
  subjects,
  errorMessage,
  action,
}: AddWorksheetFormProps) {
  const [assignToAll, setAssignToAll] = useState(false);
  const canSubmit = classes.length > 0 || assignToAll;

  return (
    <main className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-4">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-zinc-900 md:text-xl">
            إضافة ورقة عمل جديدة
          </h1>
          <p className="text-sm text-zinc-500">
            أضف ورقة عمل جديدة وستظهر فوراً في قسم أوراق العمل للمستخدمين تحت الفصل الدراسي المحدد.
          </p>
        </div>

        {/* Error */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <svg
              className="mt-0.5 h-4 w-4 shrink-0"
              fill="none"
              viewBox="0 0 20 20"
              aria-hidden
            >
              <path
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                d="M10 6v4m0 4h.01M3 10a7 7 0 1 1 14 0A7 7 0 0 1 3 10Z"
              />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* No classes warning */}
        {classes.length === 0 && !assignToAll && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            لا توجد فصول دراسية بعد.{" "}
            <a
              href="/dashboard/classes/new"
              className="underline font-semibold"
            >
              أضف فصلاً من إدارة الفصول
            </a>{" "}
            ثم عد هنا لإضافة ورقة العمل.
          </div>
        )}

        <form action={action} className="grid grid-cols-2 gap-5 md:grid-cols-1">
          {/* Title — full width */}
          <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
            <label
              className="text-sm font-semibold text-zinc-700"
              htmlFor="title"
            >
              اسم ورقة العمل
            </label>
            <input
              id="title"
              name="title"
              required
              placeholder="مثال: ورقة عمل درس الفيروسات"
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Class (grade) — from إدارة الصفوف */}
          <div className="flex flex-col gap-2">
            <label
              className="text-sm font-semibold text-zinc-700"
              htmlFor="classId"
            >
              الصف الدراسي / الفصل
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-600">
              <input
                type="checkbox"
                name="assignToAllClasses"
                value="true"
                checked={assignToAll}
                onChange={(event) => setAssignToAll(event.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
              />
              Assign to all classes
            </label>
            <select
              id="classId"
              name="classId"
              required={!assignToAll}
              disabled={assignToAll || classes.length === 0}
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">اختر الصف / الفصل</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-zinc-400">
              الفصول الدراسية تُدار من{" "}
              <a
                href="/dashboard/classes"
                className="text-blue-600 underline"
                target="_blank"
              >
                إدارة الفصول
              </a>
            </p>
          </div>

          {/* Subject — from external API */}
          <div className="flex flex-col gap-2">
            <label
              className="text-sm font-semibold text-zinc-700"
              htmlFor="subject"
            >
              المادة الدراسية
            </label>
            <select
              id="subject"
              name="subject"
              required
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">اختر المادة</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Semester */}
          <div className="flex flex-col gap-2">
            <label
              className="text-sm font-semibold text-zinc-700"
              htmlFor="semester"
            >
              الفصل الدراسي
            </label>
            <select
              id="semester"
              name="semester"
              required
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">اختر الفصل</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* PDF Upload — full width */}
          <div className="col-span-2 flex flex-col gap-2 md:col-span-1">
            <label
              className="text-sm font-semibold text-zinc-700"
              htmlFor="pdfFile"
            >
              ملف ورقة العمل (PDF)
            </label>
            <input
              id="pdfFile"
              name="pdfFile"
              type="file"
              accept="application/pdf,.pdf"
              required
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm file:ml-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
            <p className="text-xs text-zinc-400">
              يقبل ملفات PDF فقط، الحد الأقصى 25MB.
            </p>
          </div>

          {/* Actions */}
          <div className="col-span-2 flex flex-wrap gap-3 pt-2 md:col-span-1">
            <SubmitButton disabled={!canSubmit} />
            <a
              href="/dashboard/papers"
              className="inline-flex h-11 items-center rounded-lg border border-zinc-300 px-5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              إلغاء
            </a>
          </div>
        </form>
      </div>
    </main>
  );
}

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="inline-flex h-11 min-w-[140px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
    >
      {pending ? (
        <>
          <svg
            className="h-4 w-4 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8z"
            />
          </svg>
          جاري الحفظ...
        </>
      ) : (
        "حفظ ورقة العمل"
      )}
    </button>
  );
}
