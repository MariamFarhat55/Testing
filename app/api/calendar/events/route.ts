import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getOptionalSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { isAdmin, isStudent, isTeacher } from "@/lib/permissions";

import { createClassCalendarEvent } from "@/lib/academic-calendar";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function parseId(input: unknown): number | null {
  const n = typeof input === "string" || typeof input === "number" ? Number(input) : NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseBoolean(input: unknown): boolean {
  return input === true || input === "true" || input === "1" || input === 1;
}

function parseDate(input: unknown): Date | null {
  if (typeof input !== "string") return null;
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeText(input: unknown): string {
  return typeof input === "string" ? input.trim() : "";
}

function normalizeCategory(
  input: unknown,
): "EXAM" | "ASSIGNMENT" | "LECTURE" | "QUIZ" | "EVENT" {
  const value = typeof input === "string" ? input.trim().toUpperCase() : "";
  if (value === "EXAM") return "EXAM";
  if (value === "ASSIGNMENT") return "ASSIGNMENT";
  if (value === "LECTURE") return "LECTURE";
  if (value === "QUIZ") return "QUIZ";
  return "EVENT";
}

async function listAccessibleClassIds(userId: number, role: string): Promise<number[]> {
  if (isAdmin(role)) {
    const classes = await prisma.class.findMany({
      where: { deletedAt: null },
      select: { id: true },
      take: 500,
    });
    return classes.map((c) => c.id);
  }

  if (isTeacher(role)) {
    const classes = await prisma.class.findMany({
      where: { deletedAt: null, teacherId: userId },
      select: { id: true },
      take: 500,
    });
    return classes.map((c) => c.id);
  }

  if (isStudent(role)) {
    const enrollments = await prisma.classEnrollment.findMany({
      where: { studentId: userId, status: "ENROLLED", class: { deletedAt: null } },
      select: { classId: true },
      take: 500,
    });
    return enrollments.map((e) => e.classId);
  }

  return [];
}

async function canWriteClass(userId: number, role: string, classId: number): Promise<boolean> {
  if (isAdmin(role)) return true;
  if (!isTeacher(role)) return false;
  const cls = await prisma.class.findFirst({
    where: { id: classId, deletedAt: null, teacherId: userId },
    select: { id: true },
  });
  return Boolean(cls);
}

// ─── GET: List events for current user's accessible classes ─────────────────
export async function GET(req: Request) {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 401 });
  }

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");

  const url = new URL(req.url);
  const classIdParam = parseId(url.searchParams.get("classId"));

  const allowedClassIds = await listAccessibleClassIds(userId, role);
  if (!allowedClassIds.length) {
    return NextResponse.json({ events: [] }, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
    });
  }

  const classIds = classIdParam
    ? allowedClassIds.filter((id) => id === classIdParam)
    : allowedClassIds;

  if (!classIds.length) {
    return NextResponse.json({ events: [] }, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
    });
  }

  const events = await prisma.academicCalendarEvent.findMany({
    where: { deletedAt: null, classId: { in: classIds } },
    include: { class: { select: { id: true, name: true } } },
    orderBy: { startAt: "asc" },
    take: 2000,
  });

  const assignments = await prisma.classAssignment.findMany({
    where: { classId: { in: classIds }, dueDate: { not: null } },
    include: { class: { select: { id: true, name: true } } },
    orderBy: { dueDate: "asc" },
    take: 2000,
  });

  const calendarEvents = [
    ...events.map((e) => ({
      id: e.id,
      title: e.title,
      start: e.startAt.toISOString(),
      end: e.endAt?.toISOString() ?? null,
      allDay: e.allDay,
      extendedProps: {
        classId: e.class.id,
        className: e.class.name,
        kind: e.kind,
        category: e.category,
        description: e.description ?? null,
        location: e.location ?? null,
        isAssignment: false,
      },
    })),
    ...assignments.map((a) => ({
      id: `assignment_${a.id}`,
      title: `واجب: ${a.title}`,
      start: a.dueDate!.toISOString(),
      end: null,
      allDay: true,
      extendedProps: {
        classId: a.class.id,
        className: a.class.name,
        kind: "EVENT",
        category: "ASSIGNMENT",
        description: a.description ?? null,
        location: null,
        isAssignment: true,
      },
    })),
  ];

  return NextResponse.json(
    {
      events: calendarEvents,
    },
    {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
    },
  );
}

// ─── POST: Create a new calendar event ──────────────────────────────────────
export async function POST(req: Request) {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 401 });
  }

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");

  if (!isAdmin(role) && !isTeacher(role)) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "صيغة الطلب غير صحيحة." }, { status: 400 });
  }

  const classId = parseId((body as any).classId);
  const title = normalizeText((body as any).title);
  const startAt = parseDate((body as any).start);
  const endAt = parseDate((body as any).end);
  const allDay = parseBoolean((body as any).allDay);
  const category = normalizeCategory((body as any).category);

  if (!classId) return NextResponse.json({ message: "الفصل مطلوب." }, { status: 400 });
  if (!title) return NextResponse.json({ message: "عنوان الحدث مطلوب." }, { status: 400 });
  if (!startAt) return NextResponse.json({ message: "تاريخ بداية غير صالح." }, { status: 400 });
  if (endAt && endAt <= startAt) return NextResponse.json({ message: "تاريخ النهاية يجب أن يكون بعد البداية." }, { status: 400 });

  const hasAccess = await canWriteClass(userId, role, classId);
  if (!hasAccess) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  try {
    const created = await createClassCalendarEvent({
      classId,
      createdById: userId,
      kind: category === "EXAM" ? "EXAM" : "EVENT",
      category,
      title,
      startAt,
      endAt: endAt ?? undefined,
      allDay,
    });

    console.log(`[POST /api/calendar/events] Created event ${created.id} for class ${classId}`);
    revalidatePath("/dashboard/calendar");
    
    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "تعذر إنشاء الحدث حالياً.";
    console.error("[POST /api/calendar/events] Error:", message);
    return NextResponse.json({ message }, { status: 500 });
  }
}
