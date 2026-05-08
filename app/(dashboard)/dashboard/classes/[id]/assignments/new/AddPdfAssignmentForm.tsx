"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addPdfAssignmentAction } from "../../actions";

export default function AddPdfAssignmentForm({ classId }: { classId: number }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setFileError(null);

    const file = formData.get("file") as File | null;
    if (!file || file.size === 0) {
      setFileError("يرجى اختيار ملف PDF");
      setLoading(false);
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("يرجى اختيار ملف بصيغة PDF فقط");
      setLoading(false);
      return;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      setFileError("حجم الملف يجب ألا يتجاوز 10 ميغابايت");
      setLoading(false);
      return;
    }

    try {
      formData.append("classId", classId.toString());
      await addPdfAssignmentAction(formData);
      router.push(`/dashboard/classes/${classId}?tab=assignments`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع أثناء الرفع.");
      setLoading(false);
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">العنوان</label>
        <input 
          type="text" 
          name="title" 
          required 
          className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-blue-500"
          placeholder="مثال: واجب الدرس الأول - الجمع والطرح"
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">ملف الواجب (PDF)</label>
        <div className="relative border-2 border-dashed border-gray-300 rounded-lg p-6 hover:bg-gray-50 transition-colors">
          <input 
            type="file" 
            name="file" 
            accept="application/pdf"
            required 
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="text-center pointer-events-none">
            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="mt-1 text-sm text-gray-600">
              اضغط لاختيار ملف PDF أو اسحب وأفلت الملف هنا
            </p>
            <p className="mt-1 text-xs text-gray-500">
              أقصى حجم للملف: 10 ميغابايت
            </p>
          </div>
        </div>
        {fileError && <p className="mt-1 text-sm text-red-600">{fileError}</p>}
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">توجيهات للطلاب (اختياري)</label>
        <textarea 
          name="description" 
          rows={3}
          className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-blue-500"
          placeholder="ملاحظات إضافية، تعليمات الحل..."
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">تاريخ التسليم (اختياري)</label>
        <input 
          type="date" 
          name="dueDate" 
          className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-blue-500"
        />
      </div>

      <button disabled={loading} type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50 flex items-center justify-center gap-2">
        {loading ? (
          <>
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            <span>جاري الرفع...</span>
          </>
        ) : (
          "رفع الواجب"
        )}
      </button>
    </form>
  );
}
