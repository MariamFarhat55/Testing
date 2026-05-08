import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth-session";

import RegisterForm from "./RegisterForm";

type RegisterPageProps = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const params = await searchParams;
  const session = await auth();

  const callbackUrl =
    params.callbackUrl && params.callbackUrl.startsWith("/")
      ? params.callbackUrl
      : "/quiz";

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main className="w-full max-w-md mx-auto min-h-[70vh] flex items-center justify-center">
      <div className="w-full bg-white/95 rounded-xl shadow-lg p-6 space-y-4">
        <h1 className="text-2xl font-bold text-center text-black">
          إنشاء حساب
        </h1>
        <p className="text-sm text-center text-zinc-600">
          سجّل حساباً كطالب للوصول للاختبارات، أو كمعلم لإضافة محتوى.
        </p>

        <RegisterForm callbackUrl={callbackUrl} />

        <p className="text-sm text-zinc-600 text-center">
          لديك حساب بالفعل؟{" "}
          <Link
            href={`/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            className="font-semibold text-accennt hover:underline"
          >
            تسجيل الدخول
          </Link>
        </p>
      </div>
    </main>
  );
}
