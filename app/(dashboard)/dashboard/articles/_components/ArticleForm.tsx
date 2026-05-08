"use client";
import Link from "next/link";
import { useFormStatus } from "react-dom";

import RichTextEditorField from "./RichTextEditorField";

type ArticleFormDefaults = {
  title: string;
  content: string;
  tags: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
};

type ArticleFormProps = {
  title: string;
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  defaultValues?: Partial<ArticleFormDefaults>;
  articleId?: number;
  errorMessage?: string;
  canControlStatus?: boolean;
};

export default function ArticleForm({
  title,
  action,
  submitLabel,
  defaultValues,
  articleId,
  errorMessage,
  canControlStatus = true,
}: ArticleFormProps) {
  return (
    <main className="w-full">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-4 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-zinc-900 md:text-xl">
            {title}
          </h1>
          <p className="text-sm text-zinc-600">
            اكتب محتوى المقال بشكل واضح مع عنوان مناسب وكلمات دلالية اختيارية.
          </p>
        </div>

        {errorMessage ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errorMessage}
          </div>
        ) : null}

        <form action={action} className="space-y-4">
          {articleId ? (
            <input type="hidden" name="id" value={articleId} />
          ) : null}

          <Field
            name="title"
            label="عنوان المقال"
            defaultValue={defaultValues?.title || ""}
          />

          <Field
            name="tags"
            label="الكلمات الدلالية (اختياري)"
            defaultValue={defaultValues?.tags || ""}
            required={false}
            placeholder="مثال: الرياضيات، تدريبات، المرحلة المتوسطة"
          />

          <RichTextEditorField
            name="content"
            label="محتوى المقال"
            defaultValue={defaultValues?.content || ""}
            placeholder="اكتب محتوى المقال هنا..."
          />

          {canControlStatus ? (
            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-semibold text-zinc-700"
                htmlFor="status"
              >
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
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
              سيتم حفظ المقال كمسودة لحين مراجعة المدير.
              <input type="hidden" name="status" value="DRAFT" />
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <SubmitButton label={submitLabel} />
            <Link
              href="/dashboard/articles"
              className="inline-flex h-11 items-center rounded-lg border border-zinc-300 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              إلغاء
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

type FieldProps = {
  name: string;
  label: string;
  defaultValue: string;
  required?: boolean;
  placeholder?: string;
};

function Field({
  name,
  label,
  defaultValue,
  required = true,
  placeholder,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-zinc-700" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        required={required}
        placeholder={placeholder}
      />
    </div>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
    >
      {pending ? "جاري الحفظ..." : label}
    </button>
  );
}
