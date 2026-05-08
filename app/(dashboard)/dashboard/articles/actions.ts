"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";

import {
  buildPublishedArticleHref,
  createArticle,
  parseArticleFormData,
  setArticleStatus,
  softDeleteArticle,
  updateArticle,
} from "@/lib/articles";
import { requireSession } from "@/lib/auth-guards";

function parseId(input: FormDataEntryValue | null): number {
  const value = typeof input === "string" ? Number(input) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف المقال غير صالح.");
  }
  return value;
}

function parseStatus(input: FormDataEntryValue | null): "DRAFT" | "PUBLISHED" {
  const value = typeof input === "string" ? input : "";
  return value === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
}

function parseUserId(input: string): number {
  const value = Number(input);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف المستخدم غير صالح.");
  }
  return value;
}

export async function createArticleAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };

  try {
    const input = parseArticleFormData(formData);
    await createArticle(input, actor);

    revalidatePath("/articles");
    revalidatePath("/dashboard/articles");
    redirect("/dashboard/articles?success=created");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "تعذر حفظ المقال حالياً.";
    redirect(`/dashboard/articles/new?error=${encodeURIComponent(message)}`);
  }
}

export async function updateArticleAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };
  const id = parseId(formData.get("id"));

  try {
    const input = parseArticleFormData(formData);
    const updatedArticle = await updateArticle(id, input, actor);

    revalidatePath("/articles");
    revalidatePath(buildPublishedArticleHref(updatedArticle.previousSlug));
    revalidatePath(buildPublishedArticleHref(updatedArticle.slug));
    revalidatePath("/dashboard/articles");

    if (updatedArticle.status === "PUBLISHED") {
      redirect(buildPublishedArticleHref(updatedArticle.slug));
    }

    redirect("/dashboard/articles?success=updated");
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "تعذر تحديث المقال حالياً.";
    redirect(
      `/dashboard/articles/${id}/edit?error=${encodeURIComponent(message)}`,
    );
  }
}

export async function toggleArticleStatusAction(
  formData: FormData,
): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };

  const id = parseId(formData.get("id"));
  const status = parseStatus(formData.get("status"));

  try {
    await setArticleStatus(id, status, actor);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "تعذر تحديث حالة المقال.";
    redirect(`/dashboard/articles?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/articles");
  revalidatePath("/articles/[slug]", "page");
  revalidatePath("/dashboard/articles");
  redirect("/dashboard/articles?success=status");
}

export async function deleteArticleAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const actor = {
    userId: parseUserId(session.user.id),
    role: session.user.role,
  };

  const id = parseId(formData.get("id"));
  try {
    await softDeleteArticle(id, actor);
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const message = error instanceof Error ? error.message : "تعذر حذف المقال.";
    redirect(`/dashboard/articles?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/articles");
  revalidatePath("/articles/[slug]", "page");
  revalidatePath("/dashboard/articles");
  redirect("/dashboard/articles?success=deleted");
}
