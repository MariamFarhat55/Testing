import Link from "next/link";
import { BrainCircuit } from "lucide-react";
import { getOptionalSession } from "@/lib/auth-guards";

export default async function QuizLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getOptionalSession();

  if (!session?.user) {
    return (
      <main className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
        <div className="mx-auto max-w-2xl space-y-6 text-center mt-20">
          <section className="flex flex-col items-center justify-center rounded-[32px] border border-zinc-200/70 bg-[linear-gradient(135deg,_rgba(240,249,255,0.98),_rgba(255,255,255,0.98)_45%,_rgba(236,253,245,0.96))] p-12 shadow-sm md:rounded-2xl md:p-8">
            <BrainCircuit className="mb-4 h-16 w-16 text-sky-400" />
            <h1 className="mt-3 text-3xl font-black text-zinc-950">
              يجب تسجيل الدخول أولًا لعرض الاختبارات
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-zinc-600">
              قم بتسجيل الدخول لتتمكن من استعراض الاختبارات المتاحة لك، والبدء في حلها، ومتابعة تقدمك.
            </p>
            <Link
              href="/auth/login"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
            >
              تسجيل الدخول
            </Link>
          </section>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
