"use server";

import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";

import { getOptionalSession } from "@/lib/auth-guards";
import { createEntityReport, parsePublicReportFormData } from "@/lib/reports";

function parseUserId(input: string | undefined): number | undefined {
  if (!input) return undefined;
  const value = Number(input);
  if (!Number.isInteger(value) || value <= 0) return undefined;
  return value;
}

export async function createQuizReportAction(
  formData: FormData,
): Promise<void> {
  const entityIdInput = formData.get("entityId");
  const quizId =
    typeof entityIdInput === "string" ? Number(entityIdInput) : NaN;
  const session = await getOptionalSession();

  if (!Number.isInteger(quizId) || quizId <= 0) {
    redirect("/quiz?report=error&message=معرف الاختبار غير صالح");
  }

  try {
    const input = parsePublicReportFormData(formData);

    await createEntityReport(input, {
      reporterId: parseUserId(session?.user?.id),
      role: session?.user?.role,
    });

    redirect(`/quiz/${quizId}?report=success`);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }
    const message =
      error instanceof Error ? error.message : "تعذر إرسال البلاغ حالياً.";
    redirect(
      `/quiz/${quizId}?report=error&message=${encodeURIComponent(message)}`,
    );
  }
}
