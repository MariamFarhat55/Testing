import Link from "next/link";

type StudentOnlyPageProps = {
  searchParams: Promise<{ from?: string }>;
};

export default async function StudentOnlyPage({
  searchParams,
}: StudentOnlyPageProps) {
  const params = await searchParams;
  const from =
    params.from && params.from.startsWith("/") ? params.from : "/quiz";

  return (
    <main className="w-full !p-0">
      <section className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
        <div className="mx-auto w-full max-w-3xl rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm md:rounded-2xl md:p-5">
          <h1 className="text-3xl font-black text-zinc-900 md:text-2xl">
            الوصول مخصص للطلاب
          </h1>
          <p className="mt-3 text-sm leading-7 text-zinc-600 md:leading-6">
            هذا القسم متاح حالياً لحسابات الطلاب فقط. يمكنك الانتقال إلى لوحة
            التحكم أو العودة للواجهة العامة.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              الذهاب إلى الداشبورد
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              العودة للرئيسية
            </Link>
            <Link
              href={from}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              إعادة المحاولة
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
