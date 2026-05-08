"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";

import { Input } from "@/components/ui/input";

type LoginFormProps = {
  callbackUrl: string;
  registerUrl: string;
  notice?: string;
};

export default function LoginForm({
  callbackUrl,
  registerUrl,
  notice,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl,
    });

    setLoading(false);

    if (!result || result.error) {
      setError("بيانات الدخول غير صحيحة");
      return;
    }

    window.location.assign(result.url ?? callbackUrl);
  };

  return (
    <main className="w-full max-w-md mx-auto min-h-[70vh] flex items-center justify-center">
      <div className="w-full bg-white/95 rounded-xl shadow-lg p-6 space-y-4">
        <h1 className="text-2xl font-bold text-center text-black">
          تسجيل الدخول
        </h1>

        <form className="space-y-4" onSubmit={onSubmit}>
          {notice ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
              {notice}
            </p>
          ) : null}

          <div className="space-y-1">
            <label className="text-sm text-black" htmlFor="email">
              البريد الإلكتروني
            </label>
            <Input
              id="email"
              type="email"
              className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              dir="ltr"
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm text-black" htmlFor="password">
              كلمة المرور
            </label>
            <Input
              id="password"
              type="password"
              className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
              dir="ltr"
            />
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="text-sm text-zinc-600">
            ليس لديك حساب؟{" "}
            <Link
              className="font-semibold text-accennt hover:underline"
              href={registerUrl}
            >
              إنشاء حساب
            </Link>
          </div>

          <button
            type="submit"
            className="w-full rounded-md bg-accennt py-2 text-white font-semibold hover:bg-accennt/90 disabled:opacity-70"
            disabled={loading}
          >
            {loading ? "جاري التحقق..." : "دخول"}
          </button>
        </form>
      </div>
    </main>
  );
}
