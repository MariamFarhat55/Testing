"use server";

import { revalidatePath } from "next/cache";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { redirect } from "next/navigation";

import { requireAdminSession } from "@/lib/auth-guards";
import {
  deleteGameImage,
  uploadGameImage,
} from "@/lib/game-images";
import {
  createGame,
  getDashboardGameById,
  parseGameFormData,
  softDeleteGame,
  updateGame,
} from "@/lib/games";

function parseId(input: FormDataEntryValue | null): number {
  const value = typeof input === "string" ? Number(input) : NaN;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error("معرّف اللعبة غير صالح.");
  }
  return value;
}

function getUploadedImage(input: FormDataEntryValue | null): File | null {
  if (!(input instanceof File) || !input.name || input.size <= 0) return null;
  return input;
}

function revalidateGames(): void {
  revalidatePath("/games");
  revalidatePath("/dashboard/games");
}

export async function createGameAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  let imagePath: string | undefined;

  try {
    const { name, link, order, status } = parseGameFormData(formData);
    const imageFile = getUploadedImage(formData.get("imageFile"));

    if (imageFile) {
      imagePath = await uploadGameImage(imageFile, name);
    }

    await createGame({ name, link, imagePath, order, status });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (imagePath) await deleteGameImage(imagePath);

    const message =
      error instanceof Error ? error.message : "تعذر حفظ اللعبة حالياً.";
    redirect(`/dashboard/games/new?error=${encodeURIComponent(message)}`);
  }

  revalidateGames();
  redirect("/dashboard/games?success=created");
}

export async function updateGameAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  const id = parseId(formData.get("id"));
  let uploadedPath: string | undefined;

  try {
    const existing = await getDashboardGameById(id);
    if (!existing) throw new Error("اللعبة غير موجودة.");

    const { name, link, order, status } = parseGameFormData(formData);
    const imageFile = getUploadedImage(formData.get("imageFile"));
    const removeExisting = formData.get("removeImage") === "1";

    let nextImagePath: string | null = existing.imagePath;

    if (removeExisting) {
      nextImagePath = null;
    }

    if (imageFile) {
      uploadedPath = await uploadGameImage(imageFile, name);
      nextImagePath = uploadedPath;
    }

    await updateGame(id, { name, link, imagePath: nextImagePath, order, status });

    // Clean up old image if replaced
    if (
      existing.imagePath &&
      nextImagePath !== existing.imagePath
    ) {
      await deleteGameImage(existing.imagePath);
    }
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (uploadedPath) await deleteGameImage(uploadedPath);

    const message =
      error instanceof Error ? error.message : "تعذر تحديث اللعبة حالياً.";
    redirect(
      `/dashboard/games/${id}/edit?error=${encodeURIComponent(message)}`,
    );
  }

  revalidateGames();
  redirect("/dashboard/games?success=updated");
}

export async function deleteGameAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  const id = parseId(formData.get("id"));

  try {
    const existing = await getDashboardGameById(id);
    await softDeleteGame(id);

    if (existing?.imagePath) {
      await deleteGameImage(existing.imagePath);
    }
  } catch (error) {
    if (isRedirectError(error)) throw error;

    const message =
      error instanceof Error ? error.message : "تعذر حذف اللعبة.";
    redirect(`/dashboard/games?error=${encodeURIComponent(message)}`);
  }

  revalidateGames();
  redirect("/dashboard/games?success=deleted");
}
