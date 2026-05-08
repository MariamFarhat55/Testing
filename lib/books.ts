import { prisma } from "@/lib/db";
import { slugify } from "@/lib/slugs";
import { ensureBookTaxonomyExists } from "@/lib/book-taxonomy";
import { isStoredBookPath } from "@/lib/book-files";
import { Prisma, type BookAdminAction } from "@prisma/client";

type BookStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type BookRecord = Awaited<ReturnType<typeof prisma.book.findFirst>>;
type Book = NonNullable<BookRecord>;

export type BookWithClass = Prisma.BookGetPayload<{
  include: { class: { select: { id: true; name: true } } };
}>;

export type PublicBookFilters = {
  stage?: string;
  grade?: string;
  subject?: string;
  semester?: string;
};

export type DashboardBooksQuery = {
  query?: string;
  page?: number;
  pageSize?: number;
};

export type BookInput = {
  title: string;
  subject: string;
  stage: string;
  grade: string;
  semester: string;
  fileUrl: string;
  status?: BookStatus;
  classId?: number | null;
};

type BookAuditActor = {
  actorId: number;
};

const MAX_DASHBOARD_BOOKS_PAGE_SIZE = 50;

const EMPTY_BOOK_FILTER_OPTIONS = {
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
  console.error(`[books] ${scope} fallback: database unavailable`, error);
}

function isPubliclyAccessibleBookFile(value: string): boolean {
  return isStoredBookPath(value);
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

function buildDashboardBooksWhere(query: string): Prisma.BookWhereInput {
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
  return Math.min(value, MAX_DASHBOARD_BOOKS_PAGE_SIZE);
}

function normalize(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

export function parseBookFormData(formData: FormData): BookInput {
  const title = normalize(formData.get("title"));
  const subject = normalize(formData.get("subject"));
  const stage = normalize(formData.get("stage"));
  const grade = normalize(formData.get("grade"));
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

  if (!title || !subject || !stage || !grade || !semester || !fileUrl) {
    throw new Error("جميع الحقول مطلوبة.");
  }

  if (!isStoredBookPath(fileUrl)) {
    throw new Error("ملف الكتاب غير صالح. يرجى رفع ملف PDF محلي.");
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
  const base = slugify(title) || `book-${Date.now()}`;

  let slug = base;
  let suffix = 1;

  while (true) {
    const existing = await prisma.book.findUnique({ where: { slug } });
    if (!existing || (ignoreId && existing.id === ignoreId)) {
      return slug;
    }
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
}

export async function listDashboardBooks(
  options: DashboardBooksQuery,
): Promise<{ items: Book[]; total: number; page: number; totalPages: number }> {
  const pageSize = getSafePageSize(options.pageSize);
  const page = options.page && options.page > 0 ? options.page : 1;
  const query = options.query?.trim() || "";
  const where = buildDashboardBooksWhere(query);

  const [items, total] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.book.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items,
    total,
    page,
    totalPages,
  };
}

export async function listAllDashboardBooks(): Promise<Book[]> {
  return prisma.book.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

export async function listPublishedBooks(
  filters: PublicBookFilters,
): Promise<BookWithClass[]> {
  try {
    const books = await prisma.book.findMany({
      where: {
        deletedAt: null,
        status: "PUBLISHED",
        stage: filters.stage || undefined,
        grade: filters.grade || undefined,
        subject: filters.subject || undefined,
        semester: filters.semester || undefined,
      },
      orderBy: [
        { stage: "asc" },
        { grade: "asc" },
        { subject: "asc" },
        { title: "asc" },
      ],
      include: {
        class: {
          select: { id: true, name: true }
        }
      }
    });

    return books.filter((book) => isPubliclyAccessibleBookFile(book.fileUrl));
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("published-books", error);
    return [];
  }
}

export async function createBook(input: BookInput): Promise<void> {
  await ensureBookTaxonomyExists(input);

  const slug = await buildUniqueSlug(input.title);

  await prisma.book.create({
    data: {
      ...input,
      slug,
    },
  });
}

export async function getBookById(id: number): Promise<Book | null> {
  return prisma.book.findFirst({
    where: {
      id,
      deletedAt: null,
    },
  });
}

export async function updateBook(id: number, input: BookInput): Promise<void> {
  await ensureBookTaxonomyExists(input);

  const slug = await buildUniqueSlug(input.title, id);

  await prisma.book.update({
    where: { id },
    data: {
      ...input,
      slug,
    },
  });
}

export async function softDeleteBook(id: number): Promise<void> {
  await prisma.book.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export async function restoreSoftDeletedBook(id: number): Promise<void> {
  await prisma.book.update({
    where: { id },
    data: { deletedAt: null },
  });
}

export async function hardDeleteBook(id: number): Promise<{ fileUrl: string }> {
  const book = await prisma.book.findUnique({
    where: { id },
    select: { fileUrl: true },
  });

  if (!book) {
    throw new Error("الكتاب غير موجود.");
  }

  await prisma.book.delete({
    where: { id },
  });

  return { fileUrl: book.fileUrl };
}

export async function setBookStatus(
  id: number,
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED",
): Promise<void> {
  if (status === "PUBLISHED") {
    const book = await prisma.book.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        fileUrl: true,
      },
    });

    if (!book || !isStoredBookPath(book.fileUrl)) {
      throw new Error("لا يمكن نشر الكتاب قبل رفع ملف PDF محلي صالح.");
    }
  }

  await prisma.book.update({
    where: { id },
    data: { status },
  });
}

export async function incrementBookDownload(id: number): Promise<void> {
  await prisma.book.update({
    where: { id },
    data: {
      downloads: {
        increment: 1,
      },
    },
  });
}

export async function incrementBookView(id: number): Promise<void> {
  await prisma.book.update({
    where: { id },
    data: {
      views: {
        increment: 1,
      },
    },
  });
}

export async function listBookFilterOptions(): Promise<{
  stages: string[];
  grades: string[];
  subjects: string[];
  semesters: string[];
}> {
  try {
    const books = await prisma.book.findMany({
      where: {
        deletedAt: null,
        status: "PUBLISHED",
      },
      select: {
        stage: true,
        grade: true,
        subject: true,
        semester: true,
        fileUrl: true,
      },
    });

    const rows = books.filter((book) =>
      isPubliclyAccessibleBookFile(book.fileUrl),
    ) as Array<{
      stage: string;
      grade: string;
      subject: string;
      semester: string;
      fileUrl: string;
    }>;

    const stages = [...new Set(rows.map((book) => book.stage))].sort();
    const grades = [...new Set(rows.map((book) => book.grade))].sort();
    const subjects = [...new Set(rows.map((book) => book.subject))].sort();
    const semesters = [...new Set(rows.map((book) => book.semester))].sort();

    return { stages, grades, subjects, semesters };
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("filter-options", error);
    return EMPTY_BOOK_FILTER_OPTIONS;
  }
}

export async function listDeletedDashboardBooks(
  options: DashboardBooksQuery,
): Promise<{
  items: Book[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const pageSize = getSafePageSize(options.pageSize);
  const page = options.page && options.page > 0 ? options.page : 1;
  const query = options.query?.trim() || "";
  const searchWhere = buildDashboardBooksWhere(query);

  const where: Prisma.BookWhereInput = {
    ...searchWhere,
    deletedAt: { not: null },
  };

  const [items, total] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.book.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items,
    total,
    page,
    totalPages,
  };
}

export async function logBookAdminAction(input: {
  bookId: number;
  action: BookAdminAction;
  actor: BookAuditActor;
  details?: Prisma.InputJsonValue;
}): Promise<void> {
  await prisma.bookAuditLog.create({
    data: {
      bookId: input.bookId,
      actorId: input.actor.actorId,
      action: input.action,
      details: input.details,
    },
  });
}

export async function enforceBookActionRateLimit(input: {
  actorId: number;
  actions: BookAdminAction[];
  limit: number;
  windowMinutes: number;
}): Promise<void> {
  const windowStart = new Date(Date.now() - input.windowMinutes * 60 * 1000);

  const count = await prisma.bookAuditLog.count({
    where: {
      actorId: input.actorId,
      action: { in: input.actions },
      createdAt: { gte: windowStart },
    },
  });

  if (count >= input.limit) {
    throw new Error(
      "تم تجاوز الحد المسموح من العمليات. حاول مرة أخرى بعد قليل.",
    );
  }
}

export async function getDashboardBookMetrics(): Promise<{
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
      prisma.book.count({ where }),
      prisma.book.count({ where: { ...where, status: "PUBLISHED" } }),
      prisma.book.count({ where: { ...where, status: "DRAFT" } }),
      prisma.book.count({ where: { ...where, status: "ARCHIVED" } }),
      prisma.book.aggregate({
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

export async function listRecentDashboardBooks(limit = 5): Promise<
  Array<{
    id: number;
    title: string;
    status: BookStatus;
    downloads: number;
    updatedAt: Date;
  }>
> {
  const safeLimit = limit > 0 ? Math.min(limit, 20) : 5;

  return prisma.book.findMany({
    where: {
      deletedAt: null,
    },
    select: {
      id: true,
      title: true,
      status: true,
      downloads: true,
      updatedAt: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
    take: safeLimit,
  });
}
