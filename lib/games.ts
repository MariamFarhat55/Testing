import { prisma } from "@/lib/db";

export type PublicGame = {
  id: number;
  name: string;
  link: string;
  imagePath: string | null;
};

export type DashboardGame = {
  id: number;
  name: string;
  link: string;
  imagePath: string | null;
  order: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: Date;
};

export async function listPublishedGames(): Promise<PublicGame[]> {
  const rows = await prisma.game.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    select: { id: true, name: true, link: true, imagePath: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });

  return rows;
}

export async function listDashboardGames(): Promise<DashboardGame[]> {
  const rows = await prisma.game.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      name: true,
      link: true,
      imagePath: true,
      order: true,
      status: true,
      createdAt: true,
    },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });

  return rows as DashboardGame[];
}

export async function getDashboardGameById(
  id: number,
): Promise<DashboardGame | null> {
  const row = await prisma.game.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      name: true,
      link: true,
      imagePath: true,
      order: true,
      status: true,
      createdAt: true,
    },
  });

  return row ? (row as DashboardGame) : null;
}

export type CreateGameInput = {
  name: string;
  link: string;
  imagePath?: string;
  order: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
};

export async function createGame(input: CreateGameInput): Promise<void> {
  await prisma.game.create({
    data: {
      name: input.name,
      link: input.link,
      imagePath: input.imagePath ?? null,
      order: input.order,
      status: input.status,
    },
  });
}

type UpdateGameInput = {
  name?: string;
  link?: string;
  imagePath?: string | null;
  order?: number;
  status?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
};

export async function updateGame(
  id: number,
  input: UpdateGameInput,
): Promise<void> {
  await prisma.game.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.link !== undefined ? { link: input.link } : {}),
      // undefined = no change; null = explicitly clear; string = set new value
      ...("imagePath" in input ? { imagePath: input.imagePath ?? null } : {}),
      ...(input.order !== undefined ? { order: input.order } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
  });
}

export async function softDeleteGame(id: number): Promise<void> {
  await prisma.game.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export function parseGameFormData(formData: FormData): {
  name: string;
  link: string;
  order: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
} {
  const name = (formData.get("name") as string | null)?.trim() ?? "";
  const link = (formData.get("link") as string | null)?.trim() ?? "";
  const rawOrder = formData.get("order");
  const rawStatus = formData.get("status");

  if (!name || name.length < 2) {
    throw new Error("اسم اللعبة يجب أن يكون حرفين على الأقل.");
  }

  if (!link || (!link.startsWith("http://") && !link.startsWith("https://"))) {
    throw new Error("الرابط غير صالح. يجب أن يبدأ بـ http:// أو https://");
  }

  const order =
    typeof rawOrder === "string" && !isNaN(Number(rawOrder))
      ? Math.max(0, Math.floor(Number(rawOrder)))
      : 0;

  const statusValue =
    rawStatus === "PUBLISHED"
      ? "PUBLISHED"
      : rawStatus === "ARCHIVED"
        ? "ARCHIVED"
        : "DRAFT";

  return { name, link, order, status: statusValue };
}
