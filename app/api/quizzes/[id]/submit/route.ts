import { NextResponse } from "next/server";

import { getOptionalSession } from "@/lib/auth-guards";
import { isStudent } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { logStudentActivity } from "@/lib/student-activity";
import { submitQuizAttempt, submitQuizAttemptAsGuest } from "@/lib/quizzes";

type RouteParams = {
  params: Promise<{ id: string }>;
};

function isDatabaseUnavailableError(error: unknown): boolean {
  return error instanceof Error
    ? error.message.includes("Can't reach database server")
    : false;
}

const GUEST_QUIZ_ATTEMPTS_COOKIE = "quiz_guest_attempts";

function parseGuestAttemptedQuizIds(cookieValue: string | null): Set<number> {
  if (!cookieValue) return new Set<number>();

  return new Set(
    cookieValue
      .split(",")
      .map((item) => Number(item.trim()))
      .filter((value) => Number.isInteger(value) && value > 0),
  );
}

function buildGuestAttemptCookieValue(ids: Set<number>): string {
  return Array.from(ids)
    .sort((a, b) => a - b)
    .join(",");
}

export async function POST(request: Request, { params }: RouteParams) {
  const session = await getOptionalSession();
  const isStudentSession =
    Boolean(session?.user?.id) && isStudent(session?.user?.role);

  const { id } = await params;
  const quizId = Number(id);
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return NextResponse.json(
      { message: "معرّف الاختبار غير صالح." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "صيغة الطلب غير صحيحة." },
      { status: 400 },
    );
  }

  const payload = body as {
    answers?: Array<{ questionId: number; selectedIndex: number }>;
    durationSec?: number;
  };

  try {
    const submitInput = {
      quizId,
      answers: Array.isArray(payload.answers) ? payload.answers : [],
      durationSec: Number(payload.durationSec) || 0,
    };

    if (isStudentSession) {
      const result = await submitQuizAttempt(
        submitInput,
        Number(session?.user?.id),
      );

      const studentId = Number(session?.user?.id);
      const quiz = await prisma.quiz.findUnique({
        where: { id: quizId },
        select: { classId: true },
      });
      if (quiz?.classId) {
        await logStudentActivity({
          classId: quiz.classId,
          studentId,
          type: "TAKE_QUIZ",
          points: 3,
          metadata: { quizId },
        });
      }

      return NextResponse.json({
        message: "تم حفظ نتيجتك بنجاح.",
        result,
      });
    }

    const attemptedIds = parseGuestAttemptedQuizIds(
      request.headers
        .get("cookie")
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${GUEST_QUIZ_ATTEMPTS_COOKIE}=`))
        ?.slice(GUEST_QUIZ_ATTEMPTS_COOKIE.length + 1) ?? null,
    );

    if (attemptedIds.has(quizId)) {
      return NextResponse.json(
        { message: "لقد استهلكت محاولة الضيف المتاحة لهذا الاختبار." },
        { status: 429 },
      );
    }

    const result = await submitQuizAttemptAsGuest(submitInput);
    attemptedIds.add(quizId);

    const response = NextResponse.json({
      message: "تم احتساب نتيجتك بنجاح.",
      result,
    });

    response.cookies.set({
      name: GUEST_QUIZ_ATTEMPTS_COOKIE,
      value: buildGuestAttemptCookieValue(attemptedIds),
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      return NextResponse.json(
        { message: "قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى بعد قليل." },
        { status: 503 },
      );
    }

    const message =
      error instanceof Error ? error.message : "تعذر إرسال النتيجة حالياً.";
    return NextResponse.json({ message }, { status: 400 });
  }
}
