import { redirect } from "next/navigation";

import { auth } from "@/lib/auth-session";

import LoginForm from "./LoginForm";

type LoginPageProps = {
  searchParams: Promise<{
    callbackUrl?: string;
    registered?: string;
    reason?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const session = await auth();
  const callbackUrl =
    params.callbackUrl && params.callbackUrl.startsWith("/")
      ? params.callbackUrl
      : "/dashboard";

  const notice =
    params.reason === "student_only"
      ? "هذا القسم متاح لحسابات الطلاب فقط."
      : params.reason === "password_changed"
        ? "تم تحديث كلمة المرور بنجاح. سجّل الدخول بكلمة المرور الجديدة."
        : params.registered === "1"
          ? "تم إنشاء الحساب بنجاح، يمكنك تسجيل الدخول الآن."
          : "";

  const registerUrl = `/auth/register?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <LoginForm
      callbackUrl={callbackUrl}
      notice={notice}
      registerUrl={registerUrl}
    />
  );
}
