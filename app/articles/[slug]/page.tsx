import Link from "next/link";
import { notFound } from "next/navigation";

import { getOptionalSession } from "@/lib/auth-guards";
import { getPublishedArticleBySlug, sanitizeArticleHtml } from "@/lib/articles";

import { createArticleReportAction } from "./actions";

type ArticleDetailsPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ report?: string; message?: string }>;
};

export default async function ArticleDetailsPage({
  params,
  searchParams,
}: ArticleDetailsPageProps) {
  const { slug: rawSlug } = await params;
  const query = await searchParams;
  const session = await getOptionalSession();
  const slug = decodeURIComponent(rawSlug);

  let article: Awaited<ReturnType<typeof getPublishedArticleBySlug>>;
  try {
    article = await getPublishedArticleBySlug(slug);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "تعذر تحميل المقال حالياً.";

    return (
      <main className="w-full max-w-4xl mx-auto py-6 space-y-5">
        <Link
          href="/articles"
          className="inline-flex rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          العودة إلى المقالات
        </Link>

        <section className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-3">
          <h1 className="text-xl font-bold text-red-900">تعذر تحميل المقال</h1>
          <p className="text-sm text-red-700">{message}</p>
        </section>
      </main>
    );
  }

  if (!article) {
    notFound();
  }

  const safeContent = sanitizeArticleHtml(article.content);

  return (
    <main className="w-full max-w-4xl mx-auto py-6 space-y-5">
      <Link
        href="/articles"
        className="inline-flex rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
      >
        العودة إلى المقالات
      </Link>

      <article className="rounded-2xl border border-zinc-200 bg-white p-6 md:p-4 shadow-sm space-y-4">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold text-zinc-900 md:text-2xl">
            {article.title}
          </h1>
          <p className="text-xs text-zinc-500">
            {new Intl.DateTimeFormat("ar-EG", {
              dateStyle: "full",
            }).format(article.createdAt)}
          </p>
          {article.tags ? (
            <p className="text-sm text-zinc-600">
              الكلمات الدلالية: {article.tags}
            </p>
          ) : null}
        </header>

        <div
          className="prose prose-zinc max-w-none leading-8 text-zinc-800"
          dir="rtl"
          dangerouslySetInnerHTML={{ __html: safeContent }}
        />

        <section className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <h2 className="text-base font-bold text-zinc-900">
            إبلاغ عن مشكلة في المقال
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            إذا لاحظت محتوى غير مناسب أو خطأ واضح يمكنك إرسال بلاغ للمراجعة.
          </p>

          {query.report === "success" ? (
            <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              تم إرسال البلاغ بنجاح. شكراً لمساهمتك.
            </p>
          ) : null}

          {query.report === "error" && query.message ? (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {query.message}
            </p>
          ) : null}

          <form action={createArticleReportAction} className="mt-4 space-y-3">
            <input type="hidden" name="articleSlug" value={article.slug} />
            <input type="hidden" name="entityType" value="ARTICLE" />
            <input type="hidden" name="entityId" value={article.id} />

            {!session?.user ? (
              <div className="space-y-1">
                <label
                  htmlFor="reporterName"
                  className="text-sm font-semibold text-zinc-700"
                >
                  الاسم
                </label>
                <input
                  id="reporterName"
                  name="reporterName"
                  placeholder="اكتب اسمك"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                />
              </div>
            ) : null}

            <div className="space-y-1">
              <label
                htmlFor="message"
                className="text-sm font-semibold text-zinc-700"
              >
                سبب البلاغ
              </label>
              <textarea
                id="message"
                name="message"
                rows={4}
                placeholder="اكتب المشكلة التي تريد الإبلاغ عنها"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              إرسال البلاغ
            </button>
          </form>
        </section>
      </article>
    </main>
  );
}
