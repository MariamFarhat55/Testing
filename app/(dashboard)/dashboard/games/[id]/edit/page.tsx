import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdminSession } from "@/lib/auth-guards";
import { getDashboardGameById } from "@/lib/games";

import { updateGameAction } from "../../actions";
import GameForm from "../../_components/GameForm";

type EditGamePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function EditGamePage({
  params,
  searchParams,
}: EditGamePageProps) {
  await requireAdminSession();

  const { id: rawId } = await params;
  const query = await searchParams;
  const id = Number(rawId);

  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  const game = await getDashboardGameById(id);
  if (!game) {
    notFound();
  }

  return (
    <main className="w-full space-y-5">
      <section className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">تعديل اللعبة</h1>
          <p className="mt-1 text-sm text-zinc-600">{game.name}</p>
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
          action={updateGameAction}
          defaultValues={{
            id: game.id,
            name: game.name,
            link: game.link,
            imagePath: game.imagePath,
            order: game.order,
            status: game.status,
          }}
          submitLabel="حفظ التعديلات"
          errorMessage={query.error}
        />
      </section>
    </main>
  );
}
