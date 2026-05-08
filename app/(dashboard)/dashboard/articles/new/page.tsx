import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { requireSession } from "@/lib/auth-guards";
import { isAdmin } from "@/lib/permissions";

import ArticleForm from "../_components/ArticleForm";
import { createArticleAction } from "../actions";

type NewArticlePageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewArticlePage({
  searchParams,
}: NewArticlePageProps) {
  const [params, session] = await Promise.all([searchParams, requireSession()]);

  return (
    <>
      <RouteFeedbackToast errorMessage={params.error} />
      <ArticleForm
        title="إضافة مقال جديد"
        action={createArticleAction}
        submitLabel="حفظ المقال"
        errorMessage={params.error}
        canControlStatus={isAdmin(session.user.role)}
      />
    </>
  );
}
