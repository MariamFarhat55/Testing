"use client";

import Link from "next/link";
import { useEffect } from "react";

type AuthErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function AuthError({ error, reset }: AuthErrorProps) {
  useEffect(() => {
    console.error("Auth route failed to render", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center px-4">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-rose-200 bg-white/95 p-6 shadow-lg">
        <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
          تعذر فتح الصفحة
        </span>

        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold text-zinc-950">
            حدثت مشكلة أثناء تحميل صفحة الحساب
          </h1>
          <p className="text-sm leading-7 text-zinc-600">
            قد تكون الخدمة غير متاحة حالياً أو حدث خلل مؤقت في التحقق من الجلسة.
            جرّب إعادة المحاولة، وإذا استمرت المشكلة فارجع إلى الصفحة الرئيسية
            ثم حاول مرة أخرى.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md bg-accennt px-4 py-2 text-sm font-semibold text-white transition hover:bg-accennt/90"
          >
            إعادة المحاولة
          </button>

          <Link
            href="/"
            className="rounded-md border border-zinc-300 px-4 py-2 text-center text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    </main>
  );
}
