import { notFound } from "next/navigation";

import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { getDashboardArticleById } from "@/lib/articles";
import { requireSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";

import ArticleForm from "../../_components/ArticleForm";
import { updateArticleAction } from "../../actions";

type EditArticlePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function EditArticlePage({
  params,
  searchParams,
}: EditArticlePageProps) {
  const { id } = await params;
  const articleId = Number(id);

  if (!Number.isInteger(articleId) || articleId <= 0) {
    notFound();
  }

  const [qs, session] = await Promise.all([searchParams, requireSession()]);

  const article = await getDashboardArticleById(articleId, {
    userId: Number(session.user.id),
    role: session.user.role,
  });

  if (!article) {
    notFound();
  }

  return (
    <>
      <RouteFeedbackToast errorMessage={qs.error} />
      <ArticleForm
        title="تعديل المقال"
        action={updateArticleAction}
        submitLabel="تحديث المقال"
        defaultValues={article}
        articleId={article.id}
        errorMessage={qs.error}
        canControlStatus={isAdmin(session.user.role)}
      />
    </>
  );
}
