import { Prisma } from "@prisma/client";

import { ensureBookTaxonomyExists } from "@/lib/book-taxonomy";
import { prisma } from "@/lib/db";
import { isStoredPaperPath } from "@/lib/paper-files";
import { slugify } from "@/lib/slugs";

type PaperStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type PaperRecord = Awaited<ReturnType<typeof prisma.paper.findFirst>>;
type Paper = NonNullable<PaperRecord>;

export type PaperWithClass = Prisma.PaperGetPayload<{
  include: { class: { select: { id: true; name: true } } };
}>;

export type PublicPaperFilters = {
  stage?: string;
  grade?: string;
  subject?: string;
  semester?: string;
};

export type DashboardPapersQuery = {
  query?: string;
  page?: number;
  pageSize?: number;
};

export type PaperInput = {
  title: string;
  subject: string;
  stage: string;
  grade: string;
  semester: string;
  fileUrl: string;
  status?: PaperStatus;
  classId?: number | null;
};

const MAX_DASHBOARD_PAPERS_PAGE_SIZE = 50;

const EMPTY_PAPER_FILTER_OPTIONS = {
  stages: [],
  grades: [],
  subjects: [],
  semesters: [],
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
  console.error(`[papers] ${scope} fallback: database unavailable`, error);
}

function isPubliclyAccessiblePaperFile(value: string): boolean {
  return isStoredPaperPath(value);
}

function normalizeArabicSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/[ى]/g, "ي")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .trim()
    .replace(/\s+/g, " ");
}

function buildDashboardSearchTerms(query: string): string[] {
  const normalized = normalizeArabicSearchText(query);
  const terms = [query.trim(), normalized].filter(Boolean);
  return [...new Set(terms)];
}

function buildDashboardPapersWhere(query: string): Prisma.PaperWhereInput {
  if (!query) {
    return { deletedAt: null };
  }

  const terms = buildDashboardSearchTerms(query);
  const searchByTerm = terms.flatMap((term) => [
    { title: { contains: term } },
    { title: { startsWith: term } },
    { subject: { contains: term } },
    { stage: { contains: term } },
    { grade: { contains: term } },
    { semester: { contains: term } },
  ]);

  return {
    deletedAt: null,
    OR: searchByTerm,
  };
}

function getSafePageSize(value?: number): number {
  if (!value || value <= 0) return 10;
  return Math.min(value, MAX_DASHBOARD_PAPERS_PAGE_SIZE);
}

function normalize(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

export function parsePaperFormData(formData: FormData): PaperInput {
  const title = normalize(formData.get("title"));
  const subject = normalize(formData.get("subject"));
  const stage = normalize(formData.get("stage")) || "غير محدد";
  const grade = normalize(formData.get("grade")) || "غير محدد";
  const semester = normalize(formData.get("semester"));
  const fileUrl = normalize(formData.get("fileUrl"));
  const assignToAllClasses = formData.get("assignToAllClasses") === "true";
  const classIdInput = normalize(formData.get("classId"));
  const classId = assignToAllClasses ? null : (classIdInput ? parseInt(classIdInput, 10) : undefined);

  const statusInput = normalize(formData.get("status"));

  const status =
    statusInput === "PUBLISHED" || statusInput === "ARCHIVED"
      ? statusInput
      : "DRAFT";

  if (!title || !subject || !semester || !fileUrl) {
    throw new Error("العنوان، المادة، الفصل، والملف حقول مطلوبة.");
  }

  if (!isStoredPaperPath(fileUrl)) {
    throw new Error("ملف الورقة غير صالح. يرجى رفع ملف PDF محلي.");
  }

  return {
    title,
    subject,
    stage,
    grade,
    semester,
    fileUrl,
    status,
    classId,
  };
}

async function buildUniqueSlug(
  title: string,
  ignoreId?: number,
): Promise<string> {
  const base = slugify(title) || `paper-${Date.now()}`;

  let slug = base;
  let suffix = 1;

  while (true) {
    const existing = await prisma.paper.findUnique({ where: { slug } });
    if (!existing || (ignoreId && existing.id === ignoreId)) {
      return slug;
    }
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
}

export async function listDashboardPapers(
  options: DashboardPapersQuery,
): Promise<{
  items: Paper[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const pageSize = getSafePageSize(options.pageSize);
  const page = options.page && options.page > 0 ? options.page : 1;
  const query = options.query?.trim() || "";
  const where = buildDashboardPapersWhere(query);

  const [items, total] = await Promise.all([
    prisma.paper.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.paper.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listPublishedPapers(
  filters: PublicPaperFilters,
  studentId?: number,
): Promise<PaperWithClass[]> {
  try {
    let enrolledClassIds: number[] = [];
    if (studentId) {
      const enrollments = await prisma.classEnrollment.findMany({
        where: { studentId, status: "ENROLLED" },
        select: { classId: true },
      });
      enrolledClassIds = enrollments.map((e) => e.classId);
    }

    const papers = await prisma.paper.findMany({
      where: {
        deletedAt: null,
        status: "PUBLISHED",
        stage: filters.stage || undefined,
        grade: filters.grade || undefined,
        subject: filters.subject || undefined,
        semester: filters.semester || undefined,
        ...(studentId
          ? {
            OR: [
              { classId: null },
              ...(enrolledClassIds.length > 0
                ? [{ classId: { in: enrolledClassIds } }]
                : []),
            ],
          }
          : {}),
      },
      orderBy: [
        { stage: "asc" },
        { grade: "asc" },
        { semester: "asc" },
        { subject: "asc" },
        { title: "asc" },
      ],
      include: {
        class: {
          select: { id: true, name: true }
        }
      }
    });

    return papers.filter((paper) =>
      isPubliclyAccessiblePaperFile(paper.fileUrl),
    );
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("published-papers", error);
    return [];
  }
}

export async function listPaperFilterOptions(
  filters: PublicPaperFilters = {},
  studentId?: number,
): Promise<{
  stages: string[];
  grades: string[];
  subjects: string[];
  semesters: string[];
}> {
  try {
    let enrolledClassIds: number[] = [];
    if (studentId) {
      const enrollments = await prisma.classEnrollment.findMany({
        where: { studentId, status: "ENROLLED" },
        select: { classId: true },
      });
      enrolledClassIds = enrollments.map((e) => e.classId);
    }

    const papers = await prisma.paper.findMany({
      where: {
        deletedAt: null,
        status: "PUBLISHED",
        stage: filters.stage || undefined,
        grade: filters.grade || undefined,
        subject: filters.subject || undefined,
        semester: filters.semester || undefined,
        ...(studentId
          ? {
            OR: [
              { classId: null },
              ...(enrolledClassIds.length > 0
                ? [{ classId: { in: enrolledClassIds } }]
                : []),
            ],
          }
          : {}),
      },
      select: {
        stage: true,
        grade: true,
        subject: true,
        semester: true,
        fileUrl: true,
      },
    });

    const visiblePapers = papers.filter((paper) =>
      isPubliclyAccessiblePaperFile(paper.fileUrl),
    );

    return {
      stages: [...new Set(visiblePapers.map((paper) => paper.stage))].sort(),
      grades: [...new Set(visiblePapers.map((paper) => paper.grade))].sort(),
      subjects: [...new Set(visiblePapers.map((paper) => paper.subject))].sort(),
      semesters: [...new Set(visiblePapers.map((paper) => paper.semester))].sort(),
    };
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("filter-options", error);
    return EMPTY_PAPER_FILTER_OPTIONS;
  }
}

export async function createPaper(input: PaperInput): Promise<void> {
  await ensureBookTaxonomyExists(input);
  const slug = await buildUniqueSlug(input.title);

  await prisma.paper.create({
    data: {
      ...input,
      slug,
    },
  });
}

export async function getPaperById(id: number, studentId?: number): Promise<Paper | null> {
  let enrolledClassIds: number[] = [];
  if (studentId) {
    const enrollments = await prisma.classEnrollment.findMany({
      where: { studentId, status: "ENROLLED" },
      select: { classId: true },
    });
    enrolledClassIds = enrollments.map((e) => e.classId);
  }

  return prisma.paper.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(studentId
        ? {
          OR: [
            { classId: null },
            ...(enrolledClassIds.length > 0
              ? [{ classId: { in: enrolledClassIds } }]
              : []),
          ],
        }
        : {}),
    },
  });
}

export async function updatePaper(
  id: number,
  input: PaperInput,
): Promise<void> {
  await ensureBookTaxonomyExists(input);
  const slug = await buildUniqueSlug(input.title, id);

  await prisma.paper.update({
    where: { id },
    data: {
      ...input,
      slug,
    },
  });
}

export async function softDeletePaper(id: number): Promise<void> {
  await prisma.paper.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export async function restoreSoftDeletedPaper(id: number): Promise<void> {
  await prisma.paper.update({
    where: { id },
    data: { deletedAt: null },
  });
}

export async function setPaperStatus(
  id: number,
  status: PaperStatus,
): Promise<void> {
  if (status === "PUBLISHED") {
    const paper = await prisma.paper.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        fileUrl: true,
      },
    });

    if (!paper || !isStoredPaperPath(paper.fileUrl)) {
      throw new Error("لا يمكن نشر الورقة قبل رفع ملف PDF محلي صالح.");
    }
  }

  await prisma.paper.update({
    where: { id },
    data: { status },
  });
}

export async function incrementPaperDownload(id: number): Promise<void> {
  await prisma.paper.update({
    where: { id },
    data: {
      downloads: {
        increment: 1,
      },
    },
  });
}

export async function incrementPaperView(id: number): Promise<void> {
  await prisma.paper.update({
    where: { id },
    data: {
      views: {
        increment: 1,
      },
    },
  });
}

export async function listDeletedDashboardPapers(
  options: DashboardPapersQuery,
): Promise<{
  items: Paper[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const pageSize = getSafePageSize(options.pageSize);
  const page = options.page && options.page > 0 ? options.page : 1;
  const query = options.query?.trim() || "";
  const searchWhere = buildDashboardPapersWhere(query);

  const where: Prisma.PaperWhereInput = {
    ...searchWhere,
    deletedAt: { not: null },
  };

  const [items, total] = await Promise.all([
    prisma.paper.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.paper.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getDashboardPaperMetrics(): Promise<{
  total: number;
  published: number;
  draft: number;
  archived: number;
  downloads: number;
  views: number;
}> {
  const where = { deletedAt: null };

  const [total, published, draft, archived, aggregateStats] = await Promise.all(
    [
      prisma.paper.count({ where }),
      prisma.paper.count({ where: { ...where, status: "PUBLISHED" } }),
      prisma.paper.count({ where: { ...where, status: "DRAFT" } }),
      prisma.paper.count({ where: { ...where, status: "ARCHIVED" } }),
      prisma.paper.aggregate({
        where,
        _sum: {
          downloads: true,
          views: true,
        },
      }),
    ],
  );

  return {
    total,
    published,
    draft,
    archived,
    downloads: aggregateStats._sum.downloads ?? 0,
    views: aggregateStats._sum.views ?? 0,
  };
}
