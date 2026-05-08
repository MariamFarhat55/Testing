"use client";

import { useState } from "react";
import { requestJoinClassAction, submitClassCodeAction } from "../actions";
import { useRouter } from "next/navigation";

export default function JoinClassForm({ classId, requiresCode }: { classId: number, requiresCode: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleJoinRequest() {
    setLoading(true);
    setError(null);
    try {
      const res = await requestJoinClassAction(classId);
      if (res?.success === false) {
        setError(res.error || "حدث خطأ أثناء إرسال الطلب.");
      } else {
        router.refresh(); // Refresh page to show updated status
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCodeSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    const code = (formData.get("code") as string)?.trim() || "";
    
    // Frontend validation
    const codeRegex = /^[A-Za-z0-9]{8}$/;
    if (!codeRegex.test(code)) {
      setError("كود الفصل يجب أن يكون 8 حروف أو أرقام فقط ولا يمكن استخدام رابط أو بريد إلكتروني");
      setLoading(false);
      return;
    }

    try {
      const res = await submitClassCodeAction(classId, code);
      if (res?.success === false) {
        setError(res.error || "الكود المدخل غير صالح.");
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || "الكود المدخل غير صالح.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 bg-gray-50 border border-gray-200 rounded-2xl p-6">
      <h3 className="text-xl font-bold text-gray-900 mb-4">الانضمام للفصل</h3>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      {requiresCode ? (
        <form action={handleCodeSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">كود الانضمام</label>
            <input 
              name="code" 
              type="text" 
              required 
              placeholder="أدخل الكود هنا..."
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
              dir="ltr"
            />
            <p className="text-xs text-gray-500 mt-1">احصل على كود الدخول من معلمك، ويُستخدم لمرة واحدة فقط.</p>
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
          >
            {loading ? "جاري التحقق..." : "تفعيل الكود والانضمام"}
          </button>
        </form>
      ) : (
        <div>
          <p className="text-gray-600 mb-4 text-sm">هذا الفصل متاح للانضمام، ولكن طلبك سيخضع لمراجعة وقبول المعلم أولاً.</p>
          <button 
            onClick={handleJoinRequest}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
          >
            {loading ? "جاري الإرسال..." : "طلب الانضمام الآن"}
          </button>
        </div>
      )}
    </div>
  );
}
