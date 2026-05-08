import BooksClient from "./BooksClient";
import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";

type BooksPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const params = await searchParams;

  return (
    <main className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
      <RouteFeedbackToast errorMessage={params.error} />

      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-[32px] border border-zinc-200/70 bg-[linear-gradient(135deg,_rgba(255,251,235,0.92),_rgba(255,255,255,0.98)_45%,_rgba(240,249,255,0.96))] p-6 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex items-start justify-between gap-4 md:flex-col md:items-start">
            <div>
              <span className="inline-flex rounded-full border border-amber-200 bg-white/85 px-3 py-1 text-xs font-bold text-amber-700">
                مكتبة منظمة وسريعة
              </span>
              <h1 className="mt-3 text-4xl font-black text-zinc-950 md:text-3xl">
                الكتب الدراسية
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-zinc-700 md:text-xs md:leading-6">
                ابحث في جميع الكتب الدراسية المتوفرة عبر المنصة وحملها بسهولة.
              </p>
            </div>
          </div>
        </header>

        <BooksClient />
      </div>
    </main>
  );
}
