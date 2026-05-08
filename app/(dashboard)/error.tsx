"use client";

import Link from "next/link";
import { useEffect } from "react";

type DashboardErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("Dashboard route failed to render", error);
  }, [error]);

  return (
    <section className="w-full min-h-[70vh] py-8 md:py-4">
      <div className="mx-auto w-full max-w-3xl px-6 md:px-3">
        <div className="overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-l from-amber-50 via-white to-orange-50 p-6 shadow-sm md:p-4">
          <span className="inline-flex rounded-full border border-amber-200 bg-white/90 px-3 py-1 text-xs font-bold text-amber-700">
            خطأ في التحميل
          </span>

          <div className="mt-4 space-y-2">
            <h1 className="text-2xl font-extrabold text-zinc-950 md:text-xl">
              حدث خطأ غير متوقع
            </h1>
            <p className="text-sm leading-7 text-zinc-600 md:text-xs md:leading-6">
              نواجه حالياً مشكلة مؤقتة في جلب بيانات هذه الصفحة. يمكنك إعادة المحاولة مباشرة، وإذا استمرت المشكلة يرجى تحديث الصفحة أو تسجيل الدخول مرة أخرى.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3 md:grid md:grid-cols-1">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-zinc-800"
            >
              إعادة المحاولة
            </button>

            <Link
              href="/auth/login"
              className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-extrabold text-zinc-700 transition hover:bg-zinc-50"
            >
              تسجيل الدخول من جديد
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
