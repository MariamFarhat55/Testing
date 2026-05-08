import Link from "next/link";

import { requireAdminSession } from "@/lib/auth-guards";

import { createGameAction } from "../actions";
import GameForm from "../_components/GameForm";

type NewGamePageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewGamePage({ searchParams }: NewGamePageProps) {
  await requireAdminSession();

  const query = await searchParams;

  return (
    <main className="w-full space-y-5">
      <section className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">إضافة لعبة جديدة</h1>
          <p className="mt-1 text-sm text-zinc-600">
            أدخل بيانات اللعبة لتظهر في صفحة الألعاب للمستخدمين.
          </p>
        </div>
        <Link
          href="/dashboard/games"
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          العودة
        </Link>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <GameForm
          action={createGameAction}
          submitLabel="إضافة اللعبة"
          errorMessage={query.error}
        />
      </section>
    </main>
  );
}
