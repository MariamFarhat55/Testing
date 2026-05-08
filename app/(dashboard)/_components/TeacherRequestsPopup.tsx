"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

export default function TeacherRequestsPopup({
  pendingCount,
}: {
  pendingCount: number;
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (pendingCount > 0) {
      const dismissedCount = sessionStorage.getItem("teacherRequestsPopupCount");
      if (dismissedCount !== pendingCount.toString()) {
        // slight delay for better UX
        const timer = setTimeout(() => setIsVisible(true), 1000);
        return () => clearTimeout(timer);
      }
    } else {
      setIsVisible(false);
    }
  }, [pendingCount]);

  if (!isVisible || pendingCount === 0) return null;

  const handleClose = () => {
    setIsVisible(false);
    sessionStorage.setItem("teacherRequestsPopupCount", pendingCount.toString());
  };

  const isPlural = pendingCount > 1;

  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-blue-200 bg-white p-5 shadow-xl transition-all duration-300 animate-in slide-in-from-bottom-5 md:bottom-4 md:right-4 md:left-4 md:max-w-[calc(100%-2rem)]"
      dir="rtl"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-zinc-900">
            طلبات معلمين جديدة
          </h3>
          <p className="mt-1 text-sm text-zinc-600">
            لديك <span className="font-bold text-blue-600">{pendingCount}</span> {isPlural ? "طلبات تسجيل معلمين" : "طلب تسجيل معلم"} بانتظار المراجعة.
          </p>
        </div>
        <button
          onClick={handleClose}
          className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex justify-end gap-2 mt-2">
        <Link
          href="/dashboard/admin/teachers"
          onClick={handleClose}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
        >
          مراجعة الطلبات
        </Link>
        <button
          onClick={handleClose}
          className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition"
        >
          تجاهل
        </button>
      </div>
    </div>
  );
}
