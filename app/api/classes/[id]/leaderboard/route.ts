import { NextResponse } from "next/server";

import { getOptionalSession, requireSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { isStudent, isTeacher, isAdmin } from "@/lib/permissions";
import { getClassLeaderboard } from "@/lib/student-analytics";

type RouteParams = { params: Promise<{ id: string }> };

function parseId(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function canAccessClassLeaderboard(userId: number, role: string, classId: number) {
  if (isAdmin(role)) return true;
  if (isTeacher(role)) {
    const cls = await prisma.class.findFirst({
      where: { id: classId, deletedAt: null, teacherId: userId },
      select: { id: true },
    });
    return Boolean(cls);
  }
  if (isStudent(role)) {
    const enr = await prisma.classEnrollment.findUnique({
      where: { classId_studentId: { classId, studentId: userId } },
      select: { status: true },
    });
    return enr?.status === "ENROLLED";
  }
  return false;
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
  const ok = await canAccessClassLeaderboard(userId, role, classId);
  if (!ok) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  const leaderboard = await getClassLeaderboard(classId);
  return NextResponse.json({ classId, leaderboard });
}

export async function POST() {
  // Reserved for future (e.g. snapshotting). Keep route explicit.
  await requireSession();
  return NextResponse.json({ message: "Not implemented" }, { status: 501 });
}

