import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { hasBookGrade } from "@/lib/book-taxonomy";
import { prisma } from "@/lib/db";

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidRole(value: string): value is "STUDENT" | "TEACHER" {
  return value === "STUDENT" || value === "TEACHER";
}

function isDatabaseUnavailableError(error: unknown): boolean {
  return error instanceof Error
    ? error.message.includes("Can't reach database server")
    : false;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      role?: string;
      grade?: string;
      teacherSubject?: string;
      whatsappNumber?: string;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const rawRole = typeof body.role === "string" ? body.role : "STUDENT";
    const role = isValidRole(rawRole) ? rawRole : "STUDENT";
    const grade = typeof body.grade === "string" ? body.grade.trim() : "";
    const teacherSubject =
      typeof body.teacherSubject === "string"
        ? body.teacherSubject.trim()
        : "";
    const whatsappNumber =
      typeof body.whatsappNumber === "string"
        ? body.whatsappNumber.trim()
        : "";

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "الاسم يجب أن يكون حرفين على الأقل" },
        { status: 400 },
      );
    }

    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "البريد الإلكتروني غير صالح" },
        { status: 400 },
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "كلمة المرور يجب ألا تقل عن 6 أحرف" },
        { status: 400 },
      );
    }

    if (role === "STUDENT") {
      if (!grade) {
        return NextResponse.json(
          { error: "يرجى اختيار الصف الدراسي" },
          { status: 400 },
        );
      }

      const gradeExists = await hasBookGrade(grade);

      if (!gradeExists) {
        return NextResponse.json(
          { error: "الصف الدراسي المختار غير متاح" },
          { status: 400 },
        );
      }
    }

    if (role === "TEACHER" && !teacherSubject) {
      return NextResponse.json(
        { error: "يرجى إدخال المادة التي تقوم بتدريسها" },
        { status: 400 },
      );
    }

    if (role === "TEACHER") {
      const phoneRegex = /^[0-9+\s\-]{8,20}$/;
      if (!whatsappNumber || !phoneRegex.test(whatsappNumber)) {
        return NextResponse.json(
          { error: "يرجى إدخال رقم واتساب صحيح" },
          { status: 400 },
        );
      }
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "البريد الإلكتروني مستخدم مسبقاً" },
        { status: 409 },
      );
    }

    const passwordHash = await hash(password, 12);
    const pendingApproval = role === "TEACHER";

    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        grade: role === "STUDENT" ? grade : null,
        pendingApproval,
        teacherSubject: role === "TEACHER" ? teacherSubject : null,
        whatsappNumber: role === "TEACHER" ? whatsappNumber : null,
      },
    });

    return NextResponse.json(
      { success: true, pendingApproval },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to register user", error);

    if (isDatabaseUnavailableError(error)) {
      return NextResponse.json(
        {
          error:
            "قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى بعد قليل.",
        },
        { status: 503 },
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2022"
    ) {
      return NextResponse.json(
        {
          error:
            "قاعدة البيانات غير محدثة. يرجى تشغيل Prisma migration الخاصة بتسجيل المعلمين.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "حدث خطأ أثناء إنشاء الحساب" },
      { status: 500 },
    );
  }
}
