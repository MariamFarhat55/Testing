import { NextResponse } from "next/server";

import { getOptionalSession } from "@/lib/auth-guards";
import { createClassCalendarEvent, listClassCalendarEvents } from "@/lib/academic-calendar";
import { prisma } from "@/lib/db";
import { isAdmin, isTeacher, isStudent } from "@/lib/permissions";

type RouteParams = { params: Promise<{ id: string }> };

function parseId(value: string): number | null {
  const n = Number(value);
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

async function canAccessClass(userId: number, role: string, classId: number) {
  if (isAdmin(role)) return { canRead: true, canWrite: true };
  if (isTeacher(role)) {
    const cls = await prisma.class.findFirst({
      where: { id: classId, deletedAt: null, teacherId: userId },
      select: { id: true },
    });
    return { canRead: Boolean(cls), canWrite: Boolean(cls) };
  }
  if (isStudent(role)) {
    const enr = await prisma.classEnrollment.findUnique({
      where: { classId_studentId: { classId, studentId: userId } },
      select: { status: true },
    });
    return { canRead: enr?.status === "ENROLLED", canWrite: false };
  }
  return { canRead: false, canWrite: false };
}

export async function GET(_req: Request, { params }: RouteParams) {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 401 });
  }

  const { id } = await params;
  const classId = parseId(id);
  if (!classId) return NextResponse.json({ message: "معرّف الفصل غير صالح." }, { status: 400 });

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");
  const access = await canAccessClass(userId, role, classId);
  if (!access.canRead) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  const events = await listClassCalendarEvents(classId);
  const assignments = await prisma.classAssignment.findMany({
    where: { classId, dueDate: { not: null } },
    orderBy: { dueDate: "asc" },
  });

  const calendarEvents = [
    ...events.map((e) => ({
      id: e.id,
      title: e.title,
      start: e.startAt.toISOString(),
      end: e.endAt?.toISOString() ?? null,
      allDay: e.allDay,
      extendedProps: {
        kind: e.kind,
        category: e.category,
        description: e.description,
        location: e.location,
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
      classId,
      events: calendarEvents,
    },
    {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
    },
  );
}

export async function POST(req: Request, { params }: RouteParams) {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 401 });
  }

  const { id } = await params;
  const classId = parseId(id);
  if (!classId) return NextResponse.json({ message: "معرّف الفصل غير صالح." }, { status: 400 });

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");
  const access = await canAccessClass(userId, role, classId);
  if (!access.canWrite) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "صيغة الطلب غير صحيحة." }, { status: 400 });
  }

  const title = typeof (body as any).title === "string" ? (body as any).title.trim() : "";
  const categoryRaw = typeof (body as any).category === "string" ? (body as any).category.trim().toUpperCase() : "";
  const category =
    categoryRaw === "ASSIGNMENT"
      ? "ASSIGNMENT"
      : categoryRaw === "LECTURE"
        ? "LECTURE"
        : categoryRaw === "EXAM"
          ? "EXAM"
          : categoryRaw === "QUIZ"
            ? "QUIZ"
            : "EVENT";
  const kind = category === "EXAM" ? "EXAM" : "EVENT";
  const startAt = parseDate((body as any).start);
  const endAt = parseDate((body as any).end);
  const allDay = parseBoolean((body as any).allDay);
  const description = typeof (body as any).description === "string" ? (body as any).description.trim() : "";
  const location = typeof (body as any).location === "string" ? (body as any).location.trim() : "";

  if (!title) return NextResponse.json({ message: "عنوان الحدث مطلوب." }, { status: 400 });
  if (!startAt) return NextResponse.json({ message: "تاريخ بداية غير صالح." }, { status: 400 });
  if (endAt && endAt < startAt) return NextResponse.json({ message: "تاريخ النهاية يجب أن يكون بعد البداية." }, { status: 400 });

  const created = await createClassCalendarEvent({
    classId,
    createdById: userId,
    kind,
    category,
    title,
    startAt,
    endAt: endAt ?? undefined,
    allDay,
    description: description || undefined,
    location: location || undefined,
  });

  return NextResponse.json({ id: created.id }, { status: 201 });
}

