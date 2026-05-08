import {
  Prisma,
  type ReportEntityType,
  type ReportStatus,
} from "@prisma/client";

import { buildPublishedArticleHref } from "@/lib/articles";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/permissions";

type ActorRole = "ADMIN" | "TEACHER" | "STUDENT" | string;

export type ReportActor = {
  reporterId?: number;
  role?: ActorRole;
};

export type CreateEntityReportInput = {
  entityType: ReportEntityType;
  entityId: number;
  message: string;
  reporterName?: string;
};

export type DashboardReportsQuery = {
  query?: string;
  status?: ReportStatus | "";
  entityType?: ReportEntityType | "";
  page?: number;
  pageSize?: number;
};

type DashboardReportItem = {
  id: number;
  message: string;
  status: ReportStatus;
  entityType: ReportEntityType;
  entityId: number;
  entityLabel: string;
  entityHref: string | null;
  reporterName: string | null;
  createdAt: Date;
  reporter: {
    id: number;
    name: string;
    email: string;
  } | null;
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

function normalize(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

function parseEntityType(value: string): ReportEntityType {
  if (value === "ARTICLE") return "ARTICLE";
  if (value === "QUIZ") return "QUIZ";
  if (value === "WORKSHEET") return "WORKSHEET";
  if (value === "GAME") return "GAME";

  throw new Error("نوع البلاغ غير صالح.");
}

function parseEntityId(value: string): number {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error("معرّف المحتوى غير صالح.");
  }

  return parsed;
}

export function parsePublicReportFormData(
  formData: FormData,
): CreateEntityReportInput {
  const entityType = parseEntityType(normalize(formData.get("entityType")));
  const entityId = parseEntityId(normalize(formData.get("entityId")));
  const message = normalize(formData.get("message"));
  const reporterName = normalize(formData.get("reporterName"));

  if (!message) {
    throw new Error("يرجى كتابة سبب البلاغ.");
  }

  if (message.length < 10) {
    throw new Error("نص البلاغ قصير جداً.");
  }

  if (message.length > 1500) {
    throw new Error("نص البلاغ طويل جداً.");
  }

  return {
    entityType,
    entityId,
    message,
    reporterName: reporterName || undefined,
  };
}

async function resolveEntity(
  input: Pick<CreateEntityReportInput, "entityType" | "entityId">,
): Promise<{ label: string; href: string | null }> {
  if (input.entityType === "ARTICLE") {
    const article = await prisma.article.findFirst({
      where: {
        id: input.entityId,
        deletedAt: null,
        status: "PUBLISHED",
      },
      select: {
        title: true,
        slug: true,
      },
    });

    if (!article) {
      throw new Error("المقال غير متاح للإبلاغ حالياً.");
    }

    return {
      label: article.title,
      href: buildPublishedArticleHref(article.slug),
    };
  }

  if (input.entityType === "QUIZ") {
    const quiz = await prisma.quiz.findFirst({
      where: {
        id: input.entityId,
        deletedAt: null,
        status: "PUBLISHED",
      },
      select: {
        title: true,
      },
    });

    if (!quiz) {
      throw new Error("الاختبار غير متاح للإبلاغ حالياً.");
    }

    return {
      label: quiz.title,
      href: `/quiz/${input.entityId}`,
    };
  }

  throw new Error("هذا النوع من البلاغات غير متاح حالياً.");
}

export async function createEntityReport(
  input: CreateEntityReportInput,
  actor: ReportActor,
): Promise<void> {
  const reporterName = input.reporterName?.trim();

  if (!actor.reporterId) {
    if (!reporterName || reporterName.length < 2) {
      throw new Error("يرجى إدخال الاسم لإرسال البلاغ.");
    }
  }

  try {
    const entity = await resolveEntity({
      entityType: input.entityType,
      entityId: input.entityId,
    });

    await prisma.report.create({
      data: {
        entityType: input.entityType,
        entityId: input.entityId,
        entityLabel: entity.label,
        message: input.message,
        reporterId: actor.reporterId,
        reporterName: reporterName || null,
      },
    });
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    throw new Error("قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى بعد قليل.");
  }
}

function mapEntityTypeLabel(type: ReportEntityType): string {
  if (type === "ARTICLE") return "مقال";
  if (type === "QUIZ") return "اختبار";
  if (type === "WORKSHEET") return "ورقة عمل";
  return "لعبة";
}

async function hydrateEntityMeta(
  reports: Array<{
    entityType: ReportEntityType;
    entityId: number;
    entityLabel: string | null;
  }>,
): Promise<Map<string, { label: string; href: string | null }>> {
  const map = new Map<string, { label: string; href: string | null }>();

  const articleIds = Array.from(
    new Set(
      reports
        .filter((item) => item.entityType === "ARTICLE")
        .map((item) => item.entityId),
    ),
  );

  const quizIds = Array.from(
    new Set(
      reports
        .filter((item) => item.entityType === "QUIZ")
        .map((item) => item.entityId),
    ),
  );

  if (articleIds.length) {
    const articles = await prisma.article.findMany({
      where: { id: { in: articleIds } },
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });

    for (const article of articles) {
      map.set(`ARTICLE:${article.id}`, {
        label: article.title,
        href: buildPublishedArticleHref(article.slug),
      });
    }
  }

  if (quizIds.length) {
    const quizzes = await prisma.quiz.findMany({
      where: { id: { in: quizIds } },
      select: {
        id: true,
        title: true,
      },
    });

    for (const quiz of quizzes) {
      map.set(`QUIZ:${quiz.id}`, {
        label: quiz.title,
        href: `/quiz/${quiz.id}`,
      });
    }
  }

  return map;
}

export async function listDashboardReports(
  options: DashboardReportsQuery,
): Promise<{
  items: DashboardReportItem[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const pageSize =
    options.pageSize && options.pageSize > 0 ? options.pageSize : 12;
  const page = options.page && options.page > 0 ? options.page : 1;
  const query = options.query?.trim() || "";
  const status =
    options.status === "PENDING" ||
    options.status === "REVIEWED" ||
    options.status === "RESOLVED"
      ? options.status
      : undefined;
  const entityType =
    options.entityType === "ARTICLE" ||
    options.entityType === "QUIZ" ||
    options.entityType === "WORKSHEET" ||
    options.entityType === "GAME"
      ? options.entityType
      : undefined;

  const where = {
    ...(status ? { status } : {}),
    ...(entityType ? { entityType } : {}),
    ...(query
      ? {
          OR: [
            { message: { contains: query } },
            { reporterName: { contains: query } },
            { entityLabel: { contains: query } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.report.count({ where }),
  ]);

  const entityMeta = await hydrateEntityMeta(rows);

  const items: DashboardReportItem[] = rows.map((row) => {
    const key = `${row.entityType}:${row.entityId}`;
    const resolved = entityMeta.get(key);
    const fallbackTypeLabel = mapEntityTypeLabel(row.entityType);
    const fallbackLabel =
      row.entityLabel || `${fallbackTypeLabel} #${row.entityId}`;

    return {
      id: row.id,
      message: row.message,
      status: row.status,
      entityType: row.entityType,
      entityId: row.entityId,
      entityLabel: resolved?.label || fallbackLabel,
      entityHref: resolved?.href || null,
      reporterName: row.reporterName,
      createdAt: row.createdAt,
      reporter: row.reporter,
    };
  });

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function setReportStatus(
  id: number,
  status: ReportStatus,
  actorRole: ActorRole,
): Promise<void> {
  if (!isAdmin(actorRole)) {
    throw new Error("فقط المدير يمكنه تحديث حالة البلاغات.");
  }

  await prisma.report.update({
    where: { id },
    data: { status },
  });
}
