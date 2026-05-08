"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addLessonAction } from "../../actions";

export default function AddLessonForm({ classId }: { classId: number }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    try {
      formData.append("classId", classId.toString());
      await addLessonAction(formData);
      router.push(`/dashboard/classes/${classId}?tab=resources`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع.");
      setLoading(false);
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">عنوان الحصة</label>
        <input 
          type="text" 
          name="title" 
          required 
          className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-blue-500"
          placeholder="مثال: الحصة المسجلة الأولى - الباب الأول"
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">رابط الفيديو</label>
        <input 
          type="url" 
          name="videoUrl" 
          required 
          className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-blue-500 text-left"
          dir="ltr"
          placeholder="https://..."
        />
        <p className="text-xs text-gray-500 mt-1">أضف رابط المشاهدة من يوتيوب أو جوجل درايف.</p>
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">وصف مختصر (اختياري)</label>
        <textarea 
          name="description" 
          rows={3}
          className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-blue-500"
        />
      </div>

      <button disabled={loading} type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50">
        {loading ? "جاري الإضافة..." : "حفظ الحصة"}
      </button>
    </form>
  );
}
