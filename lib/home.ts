import { prisma } from "@/lib/db";
import { isStoredBookPath } from "@/lib/book-files";
import { isStoredPaperPath } from "@/lib/paper-files";
import { Prisma } from "@prisma/client";

export type HomepageMetrics = {
  totalResources: number;
  publishedBooks: number;
  publishedPapers: number;
  publishedArticles: number;
  publishedQuizzes: number;
  interactiveQuestions: number;
  bookDownloads: number;
  quizAttempts: number;
};

const EMPTY_HOMEPAGE_METRICS: HomepageMetrics = {
  totalResources: 0,
  publishedBooks: 0,
  publishedPapers: 0,
  publishedArticles: 0,
  publishedQuizzes: 0,
  interactiveQuestions: 0,
  bookDownloads: 0,
  quizAttempts: 0,
};

const EMPTY_FEATURED_CONTENT = {
  books: [],
  articles: [],
  quizzes: [],
};

const loggedHomeDbFallbackScopes = new Set<string>();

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

function logHomepageFallback(scope: string, error: unknown): void {
  if (isDatabaseUnavailableError(error)) {
    if (process.env.NODE_ENV === "development") {
      if (loggedHomeDbFallbackScopes.has(scope)) {
        return;
      }

      loggedHomeDbFallbackScopes.add(scope);
    }

    console.error(`[home] ${scope} fallback: database unavailable`);
    return;
  }

  console.error(`[home] ${scope} fallback: unexpected error`, error);
}

function isPublicHomepageBookFile(value: string): boolean {
  return isStoredBookPath(value);
}

function isPublicHomepagePaperFile(value: string): boolean {
  return isStoredPaperPath(value);
}

export async function getHomepageMetrics(): Promise<HomepageMetrics> {
  const publishedWhere = {
    deletedAt: null,
    status: "PUBLISHED" as const,
  };

  try {
    const [
      publishedBooks,
      publishedPapers,
      publishedArticles,
      publishedQuizzes,
      quizAttempts,
      questionCount,
    ] = await Promise.all([
      prisma.book.findMany({
        where: publishedWhere,
        select: {
          fileUrl: true,
          downloads: true,
        },
      }),
      prisma.paper.findMany({
        where: publishedWhere,
        select: {
          fileUrl: true,
        },
      }),
      prisma.article.count({ where: publishedWhere }),
      prisma.quiz.count({ where: publishedWhere }),
      prisma.quizResult.count({
        where: {
          quiz: publishedWhere,
        },
      }),
      prisma.question.count({
        where: {
          quiz: publishedWhere,
        },
      }),
    ]);

    const visibleBooks = publishedBooks.filter((book) =>
      isPublicHomepageBookFile(book.fileUrl),
    );
    const visiblePapers = publishedPapers.filter((paper) =>
      isPublicHomepagePaperFile(paper.fileUrl),
    );
    const bookDownloads = visibleBooks.reduce(
      (sum, book) => sum + book.downloads,
      0,
    );

    return {
      totalResources:
        visibleBooks.length +
        visiblePapers.length +
        publishedArticles +
        publishedQuizzes,
      publishedBooks: visibleBooks.length,
      publishedPapers: visiblePapers.length,
      publishedArticles,
      publishedQuizzes,
      interactiveQuestions: questionCount,
      bookDownloads,
      quizAttempts,
    };
  } catch (error) {
    logHomepageFallback("metrics", error);
    return EMPTY_HOMEPAGE_METRICS;
  }
}

export async function getHomepageFeaturedContent(
  limit = 3,
  user?: { id: string; role: string } | null
): Promise<{
  books: Array<{
    id: number;
    title: string;
    subject: string;
    stage: string;
    grade: string;
    semester: string;
    downloads: number;
  }>;
  articles: Array<{
    id: number;
    title: string;
    slug: string;
    content: string;
    tags: string | null;
    createdAt: Date;
  }>;
  quizzes: Array<{
    id: number;
    title: string;
    description: string | null;
    timeLimitSec: number | null;
    questionsCount: number;
    attemptsCount: number;
  }>;
}> {
  const safeLimit = limit > 0 ? Math.min(limit, 6) : 3;

  try {
    let quizzesPromise: Promise<any> = Promise.resolve([]);

    if (user) {
      if (user.role === "ADMIN" || user.role === "TEACHER") {
        quizzesPromise = prisma.quiz.findMany({
          where: {
            deletedAt: null,
            status: "PUBLISHED",
          },
          select: {
            id: true,
            title: true,
            description: true,
            timeLimitSec: true,
            _count: {
              select: {
                questions: true,
                results: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          take: safeLimit,
        });
      } else if (user.role === "STUDENT") {
        const studentId = parseInt(user.id, 10);
        quizzesPromise = prisma.classEnrollment
          .findMany({
            where: { studentId, status: "ENROLLED" },
            select: { classId: true },
          })
          .then((enrollments) => {
            const enrolledClassIds = enrollments.map((e) => e.classId);
            return prisma.quiz.findMany({
              where: {
                deletedAt: null,
                status: "PUBLISHED",
                OR: [
                  { classes: { none: {} }, classId: null },
                  ...(enrolledClassIds.length > 0
                    ? [{ classes: { some: { id: { in: enrolledClassIds } } } }]
                    : []),
                  ...(enrolledClassIds.length > 0
                    ? [{ classId: { in: enrolledClassIds } }]
                    : []),
                ],
              },
              select: {
                id: true,
                title: true,
                description: true,
                timeLimitSec: true,
                _count: {
                  select: {
                    questions: true,
                    results: true,
                  },
                },
              },
              orderBy: {
                createdAt: "desc",
              },
              take: safeLimit,
            });
          });
      }
    }

    const [books, articles, quizzes] = await Promise.all([
      prisma.book.findMany({
        where: {
          deletedAt: null,
          status: "PUBLISHED",
        },
        select: {
          id: true,
          title: true,
          subject: true,
          stage: true,
          grade: true,
          semester: true,
          downloads: true,
          fileUrl: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.article.findMany({
        where: {
          deletedAt: null,
          status: "PUBLISHED",
        },
        select: {
          id: true,
          title: true,
          slug: true,
          content: true,
          tags: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: safeLimit,
      }),
      quizzesPromise,
    ]);

    return {
      books: books
        .filter((book) => isPublicHomepageBookFile(book.fileUrl))
        .slice(0, safeLimit)
        .map(({ fileUrl: _fileUrl, ...book }) => book),
      articles,
      quizzes: quizzes.map((quiz) => ({
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        timeLimitSec: quiz.timeLimitSec,
        questionsCount: quiz._count.questions,
        attemptsCount: quiz._count.results,
      })),
    };
  } catch (error) {
    logHomepageFallback("featured-content", error);
    return EMPTY_FEATURED_CONTENT;
  }
}
