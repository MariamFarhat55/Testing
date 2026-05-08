import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isAdmin, isStudent, isTeacher } from "@/lib/permissions";
import { isStoredQuestionImagePath } from "@/lib/question-images";
import { slugify } from "@/lib/slugs";

type QuizStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type ActorRole = "ADMIN" | "TEACHER" | "STUDENT" | string;

const DEFAULT_MAX_ATTEMPTS = 1;

function isDatabaseUnavailableError(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    const err = error as Error & { code?: string };
    if (err.name === "PrismaClientInitializationError") {
      return true;
    }
    if (err.name === "PrismaClientKnownRequestError" && err.code === "P1001") {
      return true;
    }
    return err.message?.includes("Can't reach database server") ?? false;
  }
  return false;
}

function logDatabaseFallback(scope: string, error?: unknown): void {
  console.error(`[quizzes] ${scope} fallback: database unavailable`, error);
}

function createDatabaseUnavailableMessage(): string {
  return "قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى بعد قليل.";
}

export type QuizActor = {
  userId: number;
  role: ActorRole;
};

export type DashboardQuizzesQuery = {
  query?: string;
  page?: number;
  pageSize?: number;
};

export type PublicQuizFilters = {
  subject?: string;
  grade?: string;
  semester?: string;
  stage?: string;
  type?: "pdf" | "interactive";
};

export type PublishedQuizListItem = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  timeLimitSec: number | null;
  questionsCount: number;
  isPdf: boolean;
  subject: string | null;
  stage: string | null;
  grade: string | null;
  semester: string | null;
};

export type QuizFilterOptions = {
  subjects: string[];
  grades: string[];
  semesters: string[];
  stages: string[];
};

export type QuizQuestionInput = {
  body: string;
  imagePath?: string;
  options: string[];
  correctIndex: number;
};

export type QuizInput = {
  title: string;
  subject?: string;
  stage?: string;
  grade?: string;
  semester?: string;
  status?: QuizStatus;
  questions: QuizQuestionInput[];
  classId?: number;
  classIds?: number[];
  isPdf?: boolean;
  pdfUrl?: string;
  pdfName?: string;
  pdfSize?: number;
  pdfMimeType?: string;
  shuffleQ?: boolean;
  shuffleA?: boolean;
};

export type QuizSubmitInput = {
  quizId: number;
  durationSec: number;
  answers: Array<{ questionId: number; selectedIndex: number }>;
};

import { Quiz, QuizAttemptLimit } from "@prisma/client";

type DashboardQuiz = Quiz & {
  _count: {
    questions: number;
    results: number;
  };
};

type DashboardQuizDetails = Quiz & {
  classes?: { id: number; name: string }[];
  questions: any[];
  attemptLimits: Array<QuizAttemptLimit & {
    student: {
      id: number;
      name: string;
      email: string;
    };
  }>;
};

function normalize(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

function parseBoolean(value: FormDataEntryValue | null): boolean {
  return value === "on" || value === "true" || value === "1";
}

function parseNumber(value: string): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildPublicQuizFiltersWhere(
  filters: PublicQuizFilters = {},
): Prisma.QuizWhereInput {
  return {
    ...(filters.subject ? { subject: filters.subject } : {}),
    ...(filters.grade ? { grade: filters.grade } : {}),
    ...(filters.semester ? { semester: filters.semester } : {}),
    ...(filters.stage ? { stage: filters.stage } : {}),
    ...(filters.type === "pdf"
      ? { isPdf: true }
      : filters.type === "interactive"
        ? { isPdf: false }
        : {}),
  };
}

function buildPublishedQuizBaseWhere(
  filters: PublicQuizFilters = {},
): Prisma.QuizWhereInput {
  return {
    deletedAt: null,
    status: "PUBLISHED",
    ...buildPublicQuizFiltersWhere(filters),
  };
}

function buildStudentQuizVisibilityWhere(
  enrolledClassIds: number[],
): Prisma.QuizWhereInput {
  return {
    OR: [
      { classes: { none: {} }, classId: null },
      ...(enrolledClassIds.length > 0
        ? [{ classes: { some: { id: { in: enrolledClassIds } } } }]
        : []),
      ...(enrolledClassIds.length > 0
        ? [{ classId: { in: enrolledClassIds } }]
        : []),
    ],
  };
}

async function listStudentEnrolledClassIds(studentId: number): Promise<number[]> {
  const enrollments = await prisma.classEnrollment.findMany({
    where: { studentId, status: "ENROLLED" },
    select: { classId: true },
  });

  return enrollments.map((enrollment) => enrollment.classId);
}

function mapPublishedQuiz(
  quiz: {
    id: number;
    slug: string;
    title: string;
    description: string | null;
    timeLimitSec: number | null;
    isPdf: boolean;
    subject: string | null;
    stage: string | null;
    grade: string | null;
    semester: string | null;
    _count: { questions: number };
  },
): PublishedQuizListItem {
  return {
    id: quiz.id,
    slug: quiz.slug,
    title: quiz.title,
    description: quiz.description,
    timeLimitSec: quiz.timeLimitSec,
    questionsCount: quiz._count.questions,
    isPdf: quiz.isPdf,
    subject: quiz.subject,
    stage: quiz.stage,
    grade: quiz.grade,
    semester: quiz.semester,
  };
}

function toSortedFilterValues(values: Array<string | null>): string[] {
  return Array.from(
    new Set(values.map((value) => value?.trim()).filter(Boolean) as string[]),
  ).sort((a, b) => a.localeCompare(b, "ar"));
}

function sanitizeQuestion(input: unknown, index: number): QuizQuestionInput {
  if (!input || typeof input !== "object") {
    throw new Error(`صيغة السؤال رقم ${index + 1} غير صحيحة.`);
  }

  const body =
    typeof (input as { body?: unknown }).body === "string"
      ? (input as { body: string }).body.trim()
      : "";
  const optionsRaw = (input as { options?: unknown }).options;
  const correctIndexRaw = (input as { correctIndex?: unknown }).correctIndex;
  const imagePathRaw = (input as { imagePath?: unknown }).imagePath;

  if (!body) {
    throw new Error(`نص السؤال رقم ${index + 1} مطلوب.`);
  }

  if (body.length < 3) {
    throw new Error(`نص السؤال رقم ${index + 1} قصير جداً.`);
  }

  if (!Array.isArray(optionsRaw)) {
    throw new Error(`خيارات السؤال رقم ${index + 1} غير صالحة.`);
  }

  const options = optionsRaw
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => Boolean(item));

  if (options.length < 2) {
    throw new Error(`السؤال رقم ${index + 1} يجب أن يحتوي خيارين على الأقل.`);
  }

  const correctIndex = Number(correctIndexRaw);
  if (!Number.isInteger(correctIndex) || correctIndex < 0) {
    throw new Error(`إجابة السؤال رقم ${index + 1} غير صالحة.`);
  }

  if (correctIndex >= options.length) {
    throw new Error(`إجابة السؤال رقم ${index + 1} خارج نطاق الخيارات.`);
  }

  const imagePath = typeof imagePathRaw === "string" ? imagePathRaw.trim() : "";

  if (imagePath && !isStoredQuestionImagePath(imagePath)) {
    throw new Error(`صورة السؤال رقم ${index + 1} غير صالحة.`);
  }

  return {
    body,
    imagePath: imagePath || undefined,
    options,
    correctIndex,
  };
}

export function parseQuizFormData(formData: FormData): QuizInput {
  const title = normalize(formData.get("title"));
  const subject = normalize(formData.get("subject"));
  const stage = normalize(formData.get("stage"));
  const grade = normalize(formData.get("grade"));
  const semester = normalize(formData.get("semester"));
  const statusInput = normalize(formData.get("status"));
  const questionsPayload = normalize(formData.get("questionsPayload"));
  const classIdInput = normalize(formData.get("classId"));
  const classId = classIdInput ? parseInt(classIdInput, 10) : undefined;

  // Parse many-to-many classIds
  const classIdsRaw = normalize(formData.get("classIds"));
  const classIds = classIdsRaw
    ? classIdsRaw
        .split(",")
        .map((v) => parseInt(v.trim(), 10))
        .filter((v) => Number.isInteger(v) && v > 0)
    : [];

  const isPdf = formData.get("isPdf") === "true";
  const pdfUrl = normalize(formData.get("pdfUrl")) || undefined;
  const pdfName = normalize(formData.get("pdfName")) || undefined;
  const pdfSizeRaw = formData.get("pdfSize");
  const pdfSize = pdfSizeRaw ? parseInt(pdfSizeRaw.toString(), 10) : undefined;
  const pdfMimeType = normalize(formData.get("pdfMimeType")) || undefined;

  if (!title) {
    throw new Error("عنوان الاختبار مطلوب.");
  }

  if (title.length < 3) {
    throw new Error("عنوان الاختبار قصير جداً.");
  }

  if (!isPdf && !questionsPayload) {
    throw new Error("أضف سؤالاً واحداً على الأقل.");
  }

  let parsedQuestions: unknown;
  try {
    parsedQuestions = questionsPayload ? JSON.parse(questionsPayload) : [];
  } catch {
    throw new Error("بيانات الأسئلة غير صالحة.");
  }

  if (!isPdf && (!Array.isArray(parsedQuestions) || !parsedQuestions.length)) {
    throw new Error("أضف سؤالاً واحداً على الأقل.");
  }

  const questions = Array.isArray(parsedQuestions) ? parsedQuestions.map((item, index) =>
    sanitizeQuestion(item, index),
  ) : [];

  const status: QuizStatus =
    statusInput === "PUBLISHED" || statusInput === "ARCHIVED"
      ? statusInput
      : "DRAFT";

  return {
    title,
    subject,
    stage,
    grade,
    semester,
    shuffleQ: false,
    shuffleA: false,
    status,
    questions,
    classId,
    classIds: classIds.length > 0 ? classIds : undefined,
    isPdf,
    pdfUrl,
    pdfName,
    pdfSize: Number.isNaN(pdfSize) ? undefined : pdfSize,
    pdfMimeType,
  };
}

function assertQuizManager(role: ActorRole): void {
  if (!isAdmin(role) && !isTeacher(role)) {
    throw new Error("غير مصرح لك بإدارة الاختبارات.");
  }
}

async function buildUniqueSlug(
  title: string,
  ignoreId?: number,
): Promise<string> {
  const base = slugify(title) || `quiz-${Date.now()}`;
  let slug = base;
  let suffix = 1;

  while (true) {
    const existing = await prisma.quiz.findUnique({ where: { slug } });
    if (!existing || (ignoreId && existing.id === ignoreId)) {
      return slug;
    }

    suffix += 1;
    slug = `${base}-${suffix}`;
  }
}

export async function listDashboardQuizzes(
  options: DashboardQuizzesQuery,
  actor: QuizActor,
): Promise<{
  items: DashboardQuiz[];
  total: number;
  page: number;
  totalPages: number;
}> {
  assertQuizManager(actor.role);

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
            { description: { contains: query } },
          ],
        }
      : {}),
  };

  try {
    const [items, total] = await Promise.all([
      prisma.quiz.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: {
              questions: true,
              results: true,
            },
          },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.quiz.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("dashboard-quizzes", error);
    return {
      items: [],
      total: 0,
      page,
      totalPages: 1,
    };
  }
}

export async function createQuiz(
  input: QuizInput,
  actor: QuizActor,
): Promise<void> {
  assertQuizManager(actor.role);

  const slug = await buildUniqueSlug(input.title);

  await prisma.quiz.create({
    data: {
      title: input.title,
      subject: input.subject,
      stage: input.stage,
      grade: input.grade,
      semester: input.semester,
      status: isTeacher(actor.role) ? "DRAFT" : input.status,
      slug,
      authorId: actor.userId,
      classId: input.classId,
      isPdf: input.isPdf ?? false,
      pdfUrl: input.pdfUrl,
      pdfName: input.pdfName,
      pdfSize: input.pdfSize,
      pdfMimeType: input.pdfMimeType,
      ...(input.classIds && input.classIds.length > 0
        ? { classes: { connect: input.classIds.map((cid) => ({ id: cid })) } }
        : {}),
      questions: {
        create: input.questions.map((question, index) => ({
          body: question.body,
          imagePath: question.imagePath,
          options: question.options,
          correctIndex: question.correctIndex,
          order: index,
        })),
      },
    },
  });
}

export async function getDashboardQuizById(
  id: number,
  actor: QuizActor,
): Promise<DashboardQuizDetails | null> {
  assertQuizManager(actor.role);

  return prisma.quiz.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(isTeacher(actor.role) ? { authorId: actor.userId } : {}),
    },
    include: {
      classes: {
        select: {
          id: true,
          name: true,
        },
      },
      questions: {
        orderBy: {
          order: "asc",
        },
      },
      attemptLimits: {
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          updatedAt: "desc",
        },
      },
    },
  });
}

export async function updateQuiz(
  id: number,
  input: QuizInput,
  actor: QuizActor,
): Promise<void> {
  assertQuizManager(actor.role);

  const existing = await prisma.quiz.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(isTeacher(actor.role) ? { authorId: actor.userId } : {}),
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!existing) {
    throw new Error("الاختبار غير موجود أو غير مصرح لك بتعديله.");
  }

  const slug = await buildUniqueSlug(input.title, id);

  await prisma.$transaction(async (tx) => {
    await tx.question.deleteMany({ where: { quizId: id } });

    await tx.quiz.update({
      where: { id },
      data: {
        title: input.title,
        subject: input.subject,
        stage: input.stage,
        grade: input.grade,
        semester: input.semester,
        slug,
        status: isTeacher(actor.role) ? existing.status : input.status,
        isPdf: input.isPdf ?? false,
        pdfUrl: input.pdfUrl !== undefined ? input.pdfUrl : null,
        pdfName: input.pdfName !== undefined ? input.pdfName : null,
        pdfSize: input.pdfSize !== undefined ? input.pdfSize : null,
        pdfMimeType: input.pdfMimeType !== undefined ? input.pdfMimeType : null,
        classes: {
          set: (input.classIds ?? []).map((cid) => ({ id: cid })),
        },
        questions: {
          create: input.questions.map((question, index) => ({
            body: question.body,
            imagePath: question.imagePath,
            options: question.options,
            correctIndex: question.correctIndex,
            order: index,
          })),
        },
      },
    });
  });
}

export async function softDeleteQuiz(
  id: number,
  actor: QuizActor,
): Promise<void> {
  assertQuizManager(actor.role);

  const existing = await prisma.quiz.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(isTeacher(actor.role) ? { authorId: actor.userId } : {}),
    },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("الاختبار غير موجود أو غير مصرح لك بحذفه.");
  }

  await prisma.quiz.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export async function setQuizStatus(
  id: number,
  status: QuizStatus,
  actor: QuizActor,
): Promise<void> {
  if (!isAdmin(actor.role)) {
    throw new Error("فقط المدير يمكنه نشر الاختبارات أو أرشفتها.");
  }

  await prisma.quiz.update({
    where: { id },
    data: { status },
  });
}

export async function upsertQuizAttemptLimit(
  quizId: number,
  studentEmail: string,
  maxAttempts: number,
  actor: QuizActor,
): Promise<void> {
  assertQuizManager(actor.role);

  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 50) {
    throw new Error("عدد المحاولات يجب أن يكون بين 1 و 50.");
  }

  const quiz = await prisma.quiz.findFirst({
    where: {
      id: quizId,
      deletedAt: null,
      ...(isTeacher(actor.role) ? { authorId: actor.userId } : {}),
    },
    select: { id: true },
  });

  if (!quiz) {
    throw new Error("الاختبار غير موجود أو غير مصرح لك بإدارته.");
  }

  const email = studentEmail.trim().toLowerCase();
  if (!email) {
    throw new Error("البريد الإلكتروني للطالب مطلوب.");
  }

  const student = await prisma.user.findFirst({
    where: {
      email,
      deletedAt: null,
    },
    select: {
      id: true,
      role: true,
    },
  });

  if (!student || !isStudent(student.role)) {
    throw new Error("تعذر العثور على طالب مطابق لهذا البريد.");
  }

  await prisma.quizAttemptLimit.upsert({
    where: {
      quizId_studentId: {
        quizId,
        studentId: student.id,
      },
    },
    update: {
      maxAttempts,
    },
    create: {
      quizId,
      studentId: student.id,
      maxAttempts,
    },
  });
}

export async function removeQuizAttemptLimit(
  limitId: number,
  actor: QuizActor,
): Promise<void> {
  assertQuizManager(actor.role);

  const existing = await prisma.quizAttemptLimit.findFirst({
    where: {
      id: limitId,
      quiz: {
        deletedAt: null,
        ...(isTeacher(actor.role) ? { authorId: actor.userId } : {}),
      },
    },
    select: {
      id: true,
    },
  });

  if (!existing) {
    throw new Error("حد المحاولات غير موجود أو غير مصرح لك بتعديله.");
  }

  await prisma.quizAttemptLimit.delete({
    where: { id: limitId },
  });
}

function parseQuestionOptions(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => Boolean(item));
}

async function getPublishedQuizWithQuestions(
  quizId: number,
): Promise<(Quiz & { questions: any[] }) | null> {
  return prisma.quiz.findFirst({
    where: {
      id: quizId,
      deletedAt: null,
      status: "PUBLISHED",
    },
    include: {
      questions: {
        orderBy: {
          order: "asc",
        },
      },
    },
  });
}

function buildAnswerMap(
  answers: QuizSubmitInput["answers"],
): Map<number, number> {
  const answerMap = new Map<number, number>();

  for (const answer of answers) {
    if (
      !answer ||
      !Number.isInteger(answer.questionId) ||
      !Number.isInteger(answer.selectedIndex)
    ) {
      continue;
    }

    answerMap.set(answer.questionId, answer.selectedIndex);
  }

  return answerMap;
}

function computeQuizAttemptResult(
  input: QuizSubmitInput,
  quiz: Quiz & { questions: any[] },
): {
  score: number;
  total: number;
  percentage: number;
  durationSec: number;
} {
  const answerMap = buildAnswerMap(input.answers);

  let score = 0;
  for (const question of quiz.questions) {
    const selected = answerMap.get(question.id);
    if (selected === question.correctIndex) {
      score += 1;
    }
  }

  const total = quiz.questions.length;
  const durationInput = Number.isFinite(input.durationSec)
    ? input.durationSec
    : 0;
  const durationRounded = Math.max(0, Math.round(durationInput));
  const durationSec = quiz.timeLimitSec
    ? Math.min(durationRounded, quiz.timeLimitSec)
    : durationRounded;

  return {
    score,
    total,
    percentage: total > 0 ? Math.round((score / total) * 100) : 0,
    durationSec,
  };
}

export async function listPublishedQuizzes(
  filters: PublicQuizFilters = {},
): Promise<PublishedQuizListItem[]> {
  try {
    const quizzes = await prisma.quiz.findMany({
      where: buildPublishedQuizBaseWhere(filters),
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        timeLimitSec: true,
        isPdf: true,
        subject: true,
        stage: true,
        grade: true,
        semester: true,
        _count: {
          select: {
            questions: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return quizzes.map(mapPublishedQuiz);
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("published-quizzes", error);
    return [];
  }
}

/**
 * Returns published quizzes visible to a specific student:
 * - Quizzes assigned to any class the student is enrolled in
 * - OR quizzes with no classes assigned (global)
 */
export async function listPublishedQuizzesForStudent(
  studentId: number,
  filters: PublicQuizFilters = {},
): Promise<PublishedQuizListItem[]> {
  try {
    const enrolledClassIds = await listStudentEnrolledClassIds(studentId);

    const quizzes = await prisma.quiz.findMany({
      where: {
        ...buildPublishedQuizBaseWhere(filters),
        ...buildStudentQuizVisibilityWhere(enrolledClassIds),
      },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        timeLimitSec: true,
        isPdf: true,
        subject: true,
        stage: true,
        grade: true,
        semester: true,
        _count: {
          select: {
            questions: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return quizzes.map(mapPublishedQuiz);
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("published-quizzes-student", error);
    return [];
  }
}

export async function listPublishedQuizFilterOptions(
  studentId?: number,
): Promise<QuizFilterOptions> {
  try {
    const enrolledClassIds = studentId
      ? await listStudentEnrolledClassIds(studentId)
      : [];

    const quizzes = await prisma.quiz.findMany({
      where: {
        deletedAt: null,
        status: "PUBLISHED",
        ...(studentId ? buildStudentQuizVisibilityWhere(enrolledClassIds) : {}),
      },
      select: {
        subject: true,
        stage: true,
        grade: true,
        semester: true,
      },
    });

    return {
      subjects: toSortedFilterValues(quizzes.map((quiz) => quiz.subject)),
      grades: toSortedFilterValues(quizzes.map((quiz) => quiz.grade)),
      semesters: toSortedFilterValues(quizzes.map((quiz) => quiz.semester)),
      stages: toSortedFilterValues(quizzes.map((quiz) => quiz.stage)),
    };
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("published-quiz-filter-options", error);
    return {
      subjects: [],
      grades: [],
      semesters: [],
      stages: [],
    };
  }
}

export async function getPublishedQuizForRunner(
  quizId: number,
  studentId: number,
): Promise<{
  quiz: {
    id: number;
    title: string;
    description: string | null;
    timeLimitSec: number | null;
    shuffleQ: boolean;
    shuffleA: boolean;
    isPdf: boolean;
    pdfUrl: string | null;
  };
  questions: Array<{
    id: number;
    body: string;
    imagePath: string | null;
    options: string[];
    order: number;
  }>;
  maxAttempts: number;
  usedAttempts: number;
  remainingAttempts: number;
}> {
  try {
    const quiz = await prisma.quiz.findFirst({
      where: {
        id: quizId,
        deletedAt: null,
        status: "PUBLISHED",
      },
      include: {
        questions: {
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    if (!quiz) {
      throw new Error("الاختبار غير متاح حالياً.");
    }

    if (!quiz.isPdf && !quiz.questions.length) {
      throw new Error("لا يحتوي هذا الاختبار على أسئلة بعد.");
    }

    const [limit, usedAttempts] = await Promise.all([
      prisma.quizAttemptLimit.findUnique({
        where: {
          quizId_studentId: {
            quizId,
            studentId,
          },
        },
        select: {
          maxAttempts: true,
        },
      }),
      prisma.quizResult.count({
        where: {
          quizId,
          userId: studentId,
        },
      }),
    ]);

    const maxAttempts = limit?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    const remainingAttempts = Math.max(0, maxAttempts - usedAttempts);

    return {
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        timeLimitSec: quiz.timeLimitSec,
        shuffleQ: quiz.shuffleQ,
        shuffleA: quiz.shuffleA,
        isPdf: quiz.isPdf,
        pdfUrl: quiz.pdfUrl,
      },
      questions: quiz.questions.map((question) => ({
        id: question.id,
        body: question.body,
        imagePath: question.imagePath,
        options: parseQuestionOptions(question.options),
        order: question.order,
      })),
      maxAttempts,
      usedAttempts,
      remainingAttempts,
    };
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("quiz-runner", error);
    throw new Error(createDatabaseUnavailableMessage());
  }
}

export async function getPublishedQuizForGuest(quizId: number): Promise<{
  quiz: {
    id: number;
    title: string;
    description: string | null;
    timeLimitSec: number | null;
    shuffleQ: boolean;
    shuffleA: boolean;
    isPdf: boolean;
    pdfUrl: string | null;
  };
  questions: Array<{
    id: number;
    body: string;
    imagePath: string | null;
    options: string[];
    order: number;
  }>;
}> {
  try {
    const quiz = await getPublishedQuizWithQuestions(quizId);

    if (!quiz) {
      throw new Error("الاختبار غير متاح حالياً.");
    }

    if (!quiz.isPdf && !quiz.questions.length) {
      throw new Error("لا يحتوي هذا الاختبار على أسئلة بعد.");
    }

    return {
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        timeLimitSec: quiz.timeLimitSec,
        shuffleQ: quiz.shuffleQ,
        shuffleA: quiz.shuffleA,
        isPdf: quiz.isPdf,
        pdfUrl: quiz.pdfUrl,
      },
      questions: quiz.questions.map((question) => ({
        id: question.id,
        body: question.body,
        imagePath: question.imagePath,
        options: parseQuestionOptions(question.options),
        order: question.order,
      })),
    };
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("quiz-runner-guest", error);
    throw new Error(createDatabaseUnavailableMessage());
  }
}

export async function submitQuizAttempt(
  input: QuizSubmitInput,
  studentId: number,
): Promise<{
  score: number;
  total: number;
  percentage: number;
  durationSec: number;
  usedAttempts: number;
  maxAttempts: number;
}> {
  if (!Array.isArray(input.answers)) {
    throw new Error("إجابات الاختبار غير صالحة.");
  }

  return prisma.$transaction(async (tx) => {
    const quiz = await tx.quiz.findFirst({
      where: {
        id: input.quizId,
        deletedAt: null,
        status: "PUBLISHED",
      },
      include: {
        questions: {
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    if (!quiz) {
      throw new Error("الاختبار غير متاح حالياً.");
    }

    if (!quiz.questions.length) {
      throw new Error("لا يحتوي هذا الاختبار على أسئلة.");
    }

    const [limit, usedAttempts] = await Promise.all([
      tx.quizAttemptLimit.findUnique({
        where: {
          quizId_studentId: {
            quizId: input.quizId,
            studentId,
          },
        },
        select: {
          maxAttempts: true,
        },
      }),
      tx.quizResult.count({
        where: {
          quizId: input.quizId,
          userId: studentId,
        },
      }),
    ]);

    const maxAttempts = limit?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    if (usedAttempts >= maxAttempts) {
      throw new Error("لقد استهلكت كل المحاولات المتاحة لهذا الاختبار.");
    }

    const result = computeQuizAttemptResult(input, quiz);

    await tx.quizResult.create({
      data: {
        quizId: input.quizId,
        userId: studentId,
        score: result.score,
        total: result.total,
        durationSec: result.durationSec,
      },
    });

    return {
      score: result.score,
      total: result.total,
      percentage: result.percentage,
      durationSec: result.durationSec,
      usedAttempts: usedAttempts + 1,
      maxAttempts,
    };
  });
}

export async function submitQuizAttemptAsGuest(
  input: QuizSubmitInput,
): Promise<{
  score: number;
  total: number;
  percentage: number;
  durationSec: number;
  usedAttempts: number;
  maxAttempts: number;
}> {
  if (!Array.isArray(input.answers)) {
    throw new Error("إجابات الاختبار غير صالحة.");
  }

  try {
    const quiz = await getPublishedQuizWithQuestions(input.quizId);

    if (!quiz) {
      throw new Error("الاختبار غير متاح حالياً.");
    }

    if (!quiz.questions.length) {
      throw new Error("لا يحتوي هذا الاختبار على أسئلة.");
    }

    const result = computeQuizAttemptResult(input, quiz);

    return {
      ...result,
      usedAttempts: 1,
      maxAttempts: 1,
    };
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("submit-attempt-guest", error);
    throw new Error(createDatabaseUnavailableMessage());
  }
}

export async function listStudentQuizAttempts(
  quizId: number,
  studentId: number,
): Promise<
  Array<{
    id: number;
    score: number;
    total: number;
    durationSec: number | null;
    takenAt: Date;
  }>
> {
  try {
    return await prisma.quizResult.findMany({
      where: {
        quizId,
        userId: studentId,
      },
      select: {
        id: true,
        score: true,
        total: true,
        durationSec: true,
        takenAt: true,
      },
      orderBy: {
        takenAt: "desc",
      },
    });
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("student-attempts", error);
    return [];
  }
}

export async function getQuizLeaderboard(
  quizId: number,
  limit = 10,
): Promise<
  Array<{
    rank: number;
    userId: number;
    name: string;
    score: number;
    total: number;
    percentage: number;
    durationSec: number | null;
    takenAt: Date;
  }>
> {
  try {
    const safeLimit = limit > 0 ? Math.min(limit, 100) : 10;

    const results = await prisma.quizResult.findMany({
      where: {
        quizId,
        quiz: {
          deletedAt: null,
          status: "PUBLISHED",
        },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        takenAt: "asc",
      },
    });

    const bestByUser = new Map<number, (typeof results)[number]>();

    for (const result of results) {
      const current = bestByUser.get(result.userId);
      if (!current) {
        bestByUser.set(result.userId, result);
        continue;
      }

      const currentPercentage =
        current.total > 0 ? (current.score / current.total) * 100 : 0;
      const nextPercentage =
        result.total > 0 ? (result.score / result.total) * 100 : 0;

      const currentDuration = current.durationSec ?? Number.MAX_SAFE_INTEGER;
      const nextDuration = result.durationSec ?? Number.MAX_SAFE_INTEGER;

      if (
        nextPercentage > currentPercentage ||
        (nextPercentage === currentPercentage &&
          nextDuration < currentDuration) ||
        (nextPercentage === currentPercentage &&
          nextDuration === currentDuration &&
          result.takenAt < current.takenAt)
      ) {
        bestByUser.set(result.userId, result);
      }
    }

    return Array.from(bestByUser.values())
      .sort((a, b) => {
        const scoreA = a.total > 0 ? a.score / a.total : 0;
        const scoreB = b.total > 0 ? b.score / b.total : 0;

        if (scoreB !== scoreA) return scoreB - scoreA;

        const durationA = a.durationSec ?? Number.MAX_SAFE_INTEGER;
        const durationB = b.durationSec ?? Number.MAX_SAFE_INTEGER;
        if (durationA !== durationB) return durationA - durationB;

        return a.takenAt.getTime() - b.takenAt.getTime();
      })
      .slice(0, safeLimit)
      .map((item, index) => ({
        rank: index + 1,
        userId: item.user.id,
        name: item.user.name,
        score: item.score,
        total: item.total,
        percentage:
          item.total > 0 ? Math.round((item.score / item.total) * 100) : 0,
        durationSec: item.durationSec,
        takenAt: item.takenAt,
      }));
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("leaderboard", error);
    return [];
  }
}

export async function getPublishedQuizMetaById(quizId: number): Promise<{
  id: number;
  title: string;
  slug: string;
} | null> {
  try {
    return await prisma.quiz.findFirst({
      where: {
        id: quizId,
        deletedAt: null,
        status: "PUBLISHED",
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });
  } catch (error) {
    if (!isDatabaseUnavailableError(error)) {
      throw error;
    }

    logDatabaseFallback("quiz-meta", error);
    throw new Error(createDatabaseUnavailableMessage());
  }
}
