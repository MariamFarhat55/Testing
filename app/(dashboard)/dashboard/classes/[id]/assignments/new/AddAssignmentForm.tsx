"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addAssignmentAction } from "../../actions";

export default function AddAssignmentForm({ classId }: { classId: number }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    try {
      formData.append("classId", classId.toString());
      await addAssignmentAction(formData);
      router.push(`/dashboard/classes/${classId}?tab=assignments`);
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
        <label className="block text-sm font-bold text-gray-700 mb-1">الوصف والمطلوب (اختياري)</label>
        <textarea 
          name="description" 
          rows={4}
          className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-blue-500"
          placeholder="اكتب توجيهات للطلاب عن كيفية الحل..."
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

      <button disabled={loading} type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50">
        {loading ? "جاري الإضافة..." : "حفظ الواجب"}
      </button>
    </form>
  );
}
