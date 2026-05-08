import Link from "next/link";
import { CalendarDays, FileText, Search } from "lucide-react";

import {
  buildPublishedArticleHref,
  extractArticlePreview,
  listPublishedArticles,
} from "@/lib/articles";

type ArticlesPageProps = {
  searchParams: Promise<{ query?: string }>;
};

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
  }).format(value);
}

export default async function ArticlesPage({
  searchParams,
}: ArticlesPageProps) {
  const params = await searchParams;
  const query = params.query || "";

  const articles = await listPublishedArticles({ query });

  return (
    <main className="w-full px-6 pb-12 pt-8 md:px-3 md:pb-8 md:pt-4">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-[32px] border border-zinc-200/70 bg-[linear-gradient(135deg,_rgba(248,250,252,0.98),_rgba(255,255,255,0.98)_45%,_rgba(240,249,255,0.96))] p-6 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex items-start justify-between gap-4 md:flex-col md:items-start">
            <div>
              <span className="inline-flex rounded-full border border-zinc-200 bg-white/90 px-3 py-1 text-xs font-bold text-zinc-700">
                تطوير مهني ومحتوى عملي
              </span>
              <h1 className="mt-3 text-4xl font-black text-zinc-950 md:text-3xl">
                المقالات التعليمية
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-zinc-700 md:text-xs md:leading-6">
                مقالات تربوية تساعد المعلم والطالب على الفهم والتطبيق والوصول
                إلى أفكار أوضح داخل تجربة قراءة مريحة.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white/90 px-4 py-3 text-right shadow-sm">
              <p className="text-xs font-bold text-zinc-500">
                عدد المقالات الحالية
              </p>
              <p className="mt-1 text-3xl font-black text-zinc-950">
                {articles.length}
              </p>
            </div>
          </div>
        </header>

        <form className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-sm md:rounded-2xl md:p-4">
          <div className="mb-4 flex items-center gap-2 text-sm font-black text-zinc-900">
            <Search className="h-4 w-4" />
            البحث في المقالات
          </div>

          <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-stretch">
            <input
              name="query"
              defaultValue={query}
              placeholder="ابحث بعنوان المقال أو المحتوى أو الكلمات الدلالية"
              className="h-12 flex-1 rounded-xl border border-zinc-300 bg-white px-4 text-sm text-zinc-900"
            />
            <button
              type="submit"
              className="h-12 rounded-xl bg-zinc-900 px-5 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
            >
              بحث
            </button>
            <Link
              href="/articles"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-zinc-300 bg-white px-4 text-sm font-extrabold text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              مسح الفلاتر
            </Link>
          </div>
        </form>

        {articles.length ? (
          <section className="grid grid-cols-3 gap-4 md:grid-cols-1">
            {articles.map((article) => (
              <article
                key={article.id}
                className="rounded-[28px] border border-zinc-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-600">
                    {article.tags || "مقال تعليمي"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-500">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(article.createdAt)}
                  </span>
                </div>

                <h2 className="mt-4 text-xl font-black leading-9 text-zinc-950 md:text-lg md:leading-8">
                  {article.title}
                </h2>
                <p className="mt-2 text-sm leading-7 text-zinc-600 md:text-xs md:leading-6">
                  {extractArticlePreview(article.content, 150)}
                </p>

                <Link
                  href={buildPublishedArticleHref(article.slug)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
                >
                  قراءة المقال
                  <FileText className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </section>
        ) : (
          <p className="rounded-3xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm font-semibold text-zinc-600 md:rounded-2xl">
            لا توجد مقالات مطابقة حالياً.
          </p>
        )}
      </div>
    </main>
  );
}
