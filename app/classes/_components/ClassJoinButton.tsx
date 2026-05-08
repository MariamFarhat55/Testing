"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { requestJoinClassAction } from "../actions";

export default function ClassJoinButton({ classId, status, requiresCode }: { classId: number, status?: string, requiresCode: boolean }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (status === "ENROLLED") {
    return (
      <Link href={`/classes/${classId}`} className="w-full text-center bg-indigo-50 text-indigo-700 py-2 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-colors">
        الدخول للفصل
      </Link>
    );
  }

  if (status === "PENDING") {
    return (
      <div className="w-full text-center bg-amber-50 text-amber-700 py-2 rounded-xl text-sm font-bold">
        طلب الانضمام قيد المراجعة
      </div>
    );
  }

  if (status === "REJECTED") {
    return (
      <div className="w-full text-center bg-red-50 text-red-700 py-2 rounded-xl text-sm font-bold">
        تم رفض طلب الانضمام
      </div>
    );
  }

  if (requiresCode) {
    return (
      <Link href={`/classes/${classId}`} className="w-full text-center bg-indigo-600 text-white py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors">
        الانضمام بواسطة كود
      </Link>
    );
  }

  return (
    <button
      onClick={async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
          await requestJoinClassAction(classId);
          router.refresh();
        } catch (error) {
          alert("حدث خطأ أثناء إرسال الطلب");
        } finally {
          setLoading(false);
        }
      }}
      disabled={loading}
      className="w-full text-center bg-indigo-600 text-white py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50"
    >
      {loading ? "جاري الإرسال..." : "طلب انضمام"}
    </button>
  );
}
