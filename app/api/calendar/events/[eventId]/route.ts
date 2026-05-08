import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getOptionalSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { isAdmin, isTeacher } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function parseId(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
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

async function canWriteEvent(userId: number, role: string, eventId: number): Promise<boolean> {
  if (isAdmin(role)) return true;
  if (!isTeacher(role)) return false;
  const event = await prisma.academicCalendarEvent.findFirst({
    where: { id: eventId, deletedAt: null },
    select: { class: { select: { teacherId: true } } },
  });
  return Boolean(event && event.class.teacherId === userId);
}

type RouteParams = { params: Promise<{ eventId: string }> };

// ─── PATCH: Update an existing event ────────────────────────────────────────
export async function PATCH(req: Request, { params }: RouteParams) {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 401 });
  }

  const { eventId } = await params;
  const id = parseId(eventId);
  if (!id) return NextResponse.json({ message: "معرّف الحدث غير صالح." }, { status: 400 });

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");

  if (!isAdmin(role) && !isTeacher(role)) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 403 });
  }

  const canWrite = await canWriteEvent(userId, role, id);
  if (!canWrite) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "صيغة الطلب غير صحيحة." }, { status: 400 });
  }

  // Parse optional fields from body
  const titleRaw = (body as any).title;
  const title = typeof titleRaw === "string" ? normalizeText(titleRaw) : undefined;
  const startAt = (body as any).start !== undefined ? parseDate((body as any).start) : undefined;
  const endAt = (body as any).end !== undefined ? parseDate((body as any).end) : undefined;
  const category = (body as any).category !== undefined ? normalizeCategory((body as any).category) : undefined;

  // Validate
  if (title !== undefined && !title) {
    return NextResponse.json({ message: "عنوان الحدث مطلوب." }, { status: 400 });
  }
  if (startAt === null) {
    return NextResponse.json({ message: "تاريخ بداية غير صالح." }, { status: 400 });
  }
  if (startAt && endAt && endAt <= startAt) {
    return NextResponse.json({ message: "تاريخ النهاية يجب أن يكون بعد البداية." }, { status: 400 });
  }

  // Build update data
  const data: Record<string, any> = {};
  if (title !== undefined) data.title = title;
  if (startAt !== undefined) data.startAt = startAt;
  if (endAt !== undefined) data.endAt = endAt;
  if (category !== undefined) {
    data.category = category;
    data.kind = category === "EXAM" ? "EXAM" : "EVENT";
  }

  try {
    const updated = await prisma.academicCalendarEvent.update({
      where: { id },
      data,
    });

    console.log(`[PATCH /api/calendar/events/${id}] Updated event ${id}`);
    revalidatePath("/dashboard/calendar");

    return NextResponse.json({ id: updated.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "تعذر تحديث الحدث حالياً.";
    console.error("[PATCH /api/calendar/events/:id] Error:", message);
    return NextResponse.json({ message }, { status: 500 });
  }
}

// ─── DELETE: Soft-delete an event ───────────────────────────────────────────
export async function DELETE(_req: Request, { params }: RouteParams) {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 401 });
  }

  const { eventId } = await params;
  const id = parseId(eventId);
  if (!id) return NextResponse.json({ message: "معرّف الحدث غير صالح." }, { status: 400 });

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");

  if (!isAdmin(role) && !isTeacher(role)) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 403 });
  }

  const canWrite = await canWriteEvent(userId, role, id);
  if (!canWrite) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  await prisma.academicCalendarEvent.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  console.log(`[DELETE /api/calendar/events/${id}] Soft-deleted event ${id}`);
  revalidatePath("/dashboard/calendar");

  return NextResponse.json({ ok: true }, {
    headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
  });
}
