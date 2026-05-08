import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isAdmin, isTeacher } from "@/lib/permissions";
import { slugify } from "@/lib/slugs";
import sanitizeHtml from "sanitize-html";

type ArticleStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type ActorRole = "ADMIN" | "TEACHER" | "STUDENT" | string;
type ArticleRecord = Awaited<ReturnType<typeof prisma.article.findFirst>>;
type Article = NonNullable<ArticleRecord>;

export type DashboardArticlesQuery = {
  query?: string;
  page?: number;
  pageSize?: number;
};

export type ArticleInput = {
  title: string;
  content: string;
  tags?: string;
  status?: ArticleStatus;
};

export type ArticleActor = {
  userId: number;
  role: ActorRole;
};

type PublicArticlesQuery = {
  query?: string;
};

function isDatabaseUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === "P1001";
  }

  return error instanceof Error
    ? error.message.includes("Can't reach database server")
    : false;
}

function logDatabaseFallback(scope: string, error: unknown): void {
  console.error(`[articles] ${scope} fallback: database unavailable`, error);
}

function normalize(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

function htmlToPlainText(value: string): string {
  const clean = sanitizeHtml(value, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/\s+/g, " ")
    .trim();

  return clean;
}

function assertArticleManager(role: ActorRole): void {
  if (!isAdmin(role) && !isTeacher(role)) {
    throw new Error("غير مصرح لك بإدارة المقالات.");
  }
}

export function parseArticleFormData(formData: FormData): ArticleInput {
  const title = normalize(formData.get("title"));
  const content = normalize(formData.get("content"));
  const contentText = htmlToPlainText(content);
  const tags = normalize(formData.get("tags"));
  const statusInput = normalize(formData.get("status"));

  const status: ArticleStatus =
    statusInput === "PUBLISHED" || statusInput === "ARCHIVED"
      ? statusInput
      : "DRAFT";

  if (!title) {
    throw new Error("عنوان المقال مطلوب.");
  }

  if (title.length < 3) {
    throw new Error("عنوان المقال قصير جداً.");
  }

  if (contentText.length > 0 && contentText.length < 20) {
    throw new Error("محتوى المقال يجب أن يكون 20 حرفاً على الأقل.");
  }

  return {
    title,
    content,
    tags: tags || undefined,
    status,
  };
}

async function buildUniqueSlug(
  title: string,
  ignoreId?: number,
): Promise<string> {
  const base = slugify(title) || `article-${Date.now()}`;

  let slug = base;
  let suffix = 1;

  while (true) {
    const existing = await prisma.article.findUnique({ where: { slug } });
    if (!existing || (ignoreId && existing.id === ignoreId)) {
      return slug;
    }
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
}

export async function listDashboardArticles(
  options: DashboardArticlesQuery,
  actor: ArticleActor,
): Promise<{
  items: Article[];
  total: number;
  page: number;
  totalPages: number;
}> {
  assertArticleManager(actor.role);

  const pageSize =
    options.pageSize && options.pageSize > 0 ? options.pageSize : 10;
  const page = options.page && options.page > 0 ? options.page : 1;
  const query = options.query?.trim() || "";

  const where = {
    deletedAt: null,
    ...(isTeacher(actor.role) ? { authorId: actor.userId } : {}),
    ...(query
      ? {
          OR: [
            { title: { contains: query } },
            { content: { contains: query } },
            { tags: { contains: query } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.article.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items,
    total,
    page,
    totalPages,
  };
}

export async function createArticle(
  input: ArticleInput,
  actor: ArticleActor,
): Promise<void> {
  assertArticleManager(actor.role);
  const slug = await buildUniqueSlug(input.title);

  await prisma.article.create({
    data: {
      title: input.title,
      content: input.content,
      tags: input.tags ?? null,
      status: isTeacher(actor.role) ? "DRAFT" : (input.status ?? "DRAFT"),
      slug,
      authorId: actor.userId,
    },
  });
}

export async function getDashboardArticleById(
  id: number,
  actor: ArticleActor,
) {
  assertArticleManager(actor.role);

  return prisma.article.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(isTeacher(actor.role) ? { authorId: actor.userId } : {}),
    },
  });
}

export async function updateArticle(
  id: number,
  input: ArticleInput,
  actor: ArticleActor,
): Promise<{ slug: string; previousSlug: string; status: ArticleStatus }> {
  assertArticleManager(actor.role);

  const existing = await getDashboardArticleById(id, actor);
  if (!existing) {
    throw new Error("المقال غير موجود أو غير مصرح لك بتعديله.");
  }

  const slug = await buildUniqueSlug(input.title, id);

  const nextStatus = isTeacher(actor.role) ? "DRAFT" : input.status;

  const article = await prisma.article.update({
    where: { id },
    data: {
      title: input.title,
      content: input.content,
      tags: input.tags ?? null,
      status: nextStatus,
      slug,
    },
    select: {
      slug: true,
      status: true,
    },
  });

  return {
    slug: article.slug,
    previousSlug: existing.slug,
    status: article.status,
  };
}

export async function setArticleStatus(
  id: number,
  status: ArticleStatus,
  actor: ArticleActor,
): Promise<void> {
  if (!isAdmin(actor.role)) {
    throw new Error("فقط المدير يمكنه نشر المقالات أو أرشفتها.");
  }

  await prisma.article.update({
    where: { id },
    data: { status },
  });
}

export async function softDeleteArticle(
  id: number,
  actor: ArticleActor,
): Promise<void> {
  if (!isAdmin(actor.role)) {
    throw new Error("فقط المدير يمكنه حذف المقالات.");
  }

  await prisma.article.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export async function listPublishedArticles(
  query: PublicArticlesQuery,
): Promise<
  Array<
    Pick<Article, "id" | "title" | "slug" | "content" | "tags" | "createdAt">
  >
> {
  const search = query.query?.trim() || "";

  try {
    return await prisma.article.findMany({
      where: {
        deletedAt: null,
        status: "PUBLISHED",
        ...(search
          ? {
              OR: [
                { title: { contains: search } },
                { content: { contains: search } },
                { tags: { contains: search } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        tags: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("published-articles", error);
    return [];
  }
}

export async function getPublishedArticleBySlug(
  slug: string,
): Promise<Article | null> {
  try {
    return await prisma.article.findFirst({
      where: {
        slug,
        deletedAt: null,
        status: "PUBLISHED",
      },
    });
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("article-details", error);
    throw new Error("قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى بعد قليل.");
  }
}

export function buildPublishedArticleHref(slug: string): string {
  return `/articles/${encodeURIComponent(slug)}`;
}

export function extractArticlePreview(
  content: string,
  maxLength = 180,
): string {
  const clean = htmlToPlainText(content);
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trim()}...`;
}

export function sanitizeArticleHtml(content: string): string {
  return sanitizeHtml(content, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "blockquote",
      "ul",
      "ol",
      "li",
      "h2",
      "h3",
      "h4",
      "a",
      "code",
      "pre",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      }),
    },
  });
}
