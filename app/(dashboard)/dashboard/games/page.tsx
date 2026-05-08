import Link from "next/link";

import { requireAdminSession } from "@/lib/auth-guards";
import { listDashboardGames } from "@/lib/games";

import { deleteGameAction } from "./actions";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "مسودة",
  PUBLISHED: "منشور",
  ARCHIVED: "مؤرشف",
};

const STATUS_CLASS: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  ARCHIVED: "bg-zinc-100 text-zinc-600",
};

type GamesPageProps = {
  searchParams: Promise<{ success?: string; error?: string }>;
};

export default async function DashboardGamesPage({
  searchParams,
}: GamesPageProps) {
  await requireAdminSession();

  const query = await searchParams;
  const games = await listDashboardGames();

  return (
    <main className="w-full space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">إدارة الألعاب</h1>
          <p className="mt-1 text-sm text-zinc-600">
            أضف وعدّل وأدر الألعاب التعليمية التي تظهر للمستخدمين.
          </p>
        </div>
        <Link
          href="/dashboard/games/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          + إضافة لعبة
        </Link>
      </section>

      {query.success === "created" ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          تمت إضافة اللعبة بنجاح.
        </p>
      ) : null}
      {query.success === "updated" ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          تم تحديث اللعبة بنجاح.
        </p>
      ) : null}
      {query.success === "deleted" ? (
        <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          تم حذف اللعبة.
        </p>
      ) : null}
      {query.error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {query.error}
        </p>
      ) : null}

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        {!games.length ? (
          <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-600">
            لا توجد ألعاب مضافة بعد.{" "}
            <Link
              href="/dashboard/games/new"
              className="font-semibold text-blue-700 hover:underline"
            >
              أضف أول لعبة
            </Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-zinc-200 text-right text-sm text-zinc-600">
                  <th className="py-2 font-semibold">الصورة</th>
                  <th className="py-2 font-semibold">الاسم</th>
                  <th className="py-2 font-semibold">الرابط</th>
                  <th className="py-2 font-semibold">الترتيب</th>
                  <th className="py-2 font-semibold">الحالة</th>
                  <th className="py-2 font-semibold">الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {games.map((game) => (
                  <tr
                    key={game.id}
                    className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none"
                  >
                    <td className="py-3">
                      {game.imagePath ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={game.imagePath}
                          alt={game.name}
                          className="h-12 w-16 rounded-lg object-cover border border-zinc-200"
                        />
                      ) : (
                        <span className="inline-flex h-12 w-16 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-100 text-xs text-zinc-400">
                          بدون
                        </span>
                      )}
                    </td>
                    <td className="py-3 font-semibold text-zinc-900">
                      {game.name}
                    </td>
                    <td className="py-3 max-w-[200px] truncate">
                      <a
                        href={game.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                        dir="ltr"
                      >
                        {game.link}
                      </a>
                    </td>
                    <td className="py-3">{game.order}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${STATUS_CLASS[game.status] ?? "bg-zinc-100 text-zinc-700"}`}
                      >
                        {STATUS_LABEL[game.status] ?? game.status}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/dashboard/games/${game.id}/edit`}
                          className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-50"
                        >
                          تعديل
                        </Link>
                        <form action={deleteGameAction}>
                          <input type="hidden" name="id" value={game.id} />
                          <button
                            type="submit"
                            className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            حذف
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
