"use client";

import { useRef, useState } from "react";

type GameFormProps = {
  action: (formData: FormData) => Promise<void>;
  defaultValues?: {
    id?: number;
    name?: string;
    link?: string;
    imagePath?: string | null;
    order?: number;
    status?: string;
  };
  submitLabel: string;
  errorMessage?: string;
};

export default function GameForm({
  action,
  defaultValues,
  submitLabel,
  errorMessage,
}: GameFormProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    defaultValues?.imagePath ?? null,
  );
  const [removeImage, setRemoveImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPreviewUrl(defaultValues?.imagePath ?? null);
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveImage(false);
  }

  function handleRemoveImage() {
    setPreviewUrl(null);
    setRemoveImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  return (
    <form action={action} className="space-y-5">
      {defaultValues?.id ? (
        <input type="hidden" name="id" value={defaultValues.id} />
      ) : null}
      <input type="hidden" name="removeImage" value={removeImage ? "1" : "0"} />

      {errorMessage ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </p>
      ) : null}

      {/* Name */}
      <div className="space-y-1">
        <label htmlFor="name" className="text-sm font-semibold text-zinc-700">
          اسم اللعبة <span className="text-red-500">*</span>
        </label>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={defaultValues?.name ?? ""}
          required
          className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="مثال: لعبة الكلمات التعليمية"
        />
      </div>

      {/* Link */}
      <div className="space-y-1">
        <label htmlFor="link" className="text-sm font-semibold text-zinc-700">
          رابط اللعبة <span className="text-red-500">*</span>
        </label>
        <input
          id="link"
          name="link"
          type="url"
          defaultValue={defaultValues?.link ?? ""}
          required
          dir="ltr"
          className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="https://..."
        />
      </div>

      {/* Image */}
      <div className="space-y-2">
        <label
          htmlFor="imageFile"
          className="text-sm font-semibold text-zinc-700"
        >
          صورة اللعبة
        </label>

        {previewUrl && !removeImage ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="معاينة الصورة"
              className="h-24 w-36 rounded-xl border border-zinc-200 object-cover"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              حذف الصورة
            </button>
          </div>
        ) : null}

        <input
          id="imageFile"
          name="imageFile"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="block w-full text-sm text-zinc-600 file:me-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-zinc-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-zinc-700 hover:file:bg-zinc-200"
        />
        <p className="text-xs text-zinc-500">PNG أو JPG أو WEBP. الحد الأقصى 5MB.</p>
      </div>

      {/* Order */}
      <div className="space-y-1">
        <label htmlFor="order" className="text-sm font-semibold text-zinc-700">
          الترتيب
        </label>
        <input
          id="order"
          name="order"
          type="number"
          min="0"
          defaultValue={defaultValues?.order ?? 0}
          className="h-10 w-32 rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-xs text-zinc-500">الأرقام الأصغر تظهر أولاً.</p>
      </div>

      {/* Status */}
      <div className="space-y-1">
        <label htmlFor="status" className="text-sm font-semibold text-zinc-700">
          الحالة
        </label>
        <select
          id="status"
          name="status"
          defaultValue={defaultValues?.status ?? "PUBLISHED"}
          className="h-10 w-48 rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="PUBLISHED">منشور</option>
          <option value="DRAFT">مسودة</option>
          <option value="ARCHIVED">مؤرشف</option>
        </select>
      </div>

      <button
        type="submit"
        className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
      >
        {submitLabel}
      </button>
    </form>
  );
}
