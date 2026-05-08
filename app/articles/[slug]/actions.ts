"use server";

import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";

import { getOptionalSession } from "@/lib/auth-guards";
import { buildPublishedArticleHref } from "@/lib/articles";
import { createEntityReport, parsePublicReportFormData } from "@/lib/reports";

function parseUserId(input: string | undefined): number | undefined {
  if (!input) return undefined;
  const value = Number(input);
  if (!Number.isInteger(value) || value <= 0) return undefined;
  return value;
}

export async function createArticleReportAction(
  formData: FormData,
): Promise<void> {
  const slugInput = formData.get("articleSlug");
  const slug = typeof slugInput === "string" ? slugInput.trim() : "";
  const articleHref = buildPublishedArticleHref(slug);
  try {
    const session = await getOptionalSession();
    const input = parsePublicReportFormData(formData);

    await createEntityReport(input, {
      reporterId: parseUserId(session?.user?.id),
      role: session?.user?.role,
    });

    redirect(`${articleHref}?report=success`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const message =
      error instanceof Error ? error.message : "تعذر إرسال البلاغ حالياً.";
    redirect(
      `${articleHref}?report=error&message=${encodeURIComponent(message)}`,
    );
  }
}
