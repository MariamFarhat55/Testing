import { NextResponse } from "next/server";

import { getOptionalSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { isAdmin, isStudent, isTeacher } from "@/lib/permissions";

export async function GET() {
  const session = await getOptionalSession();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "غير مصرح." }, { status: 401 });
  }

  const userId = Number(session.user.id);
  const role = String(session.user.role || "");

  if (isAdmin(role)) {
    const classes = await prisma.class.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({
      classes: classes.map((c) => ({ id: c.id, name: c.name, canWrite: true })),
    });
  }

  if (isTeacher(role)) {
    const classes = await prisma.class.findMany({
      where: { deletedAt: null, teacherId: userId },
      select: { id: true, name: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({
      classes: classes.map((c) => ({ id: c.id, name: c.name, canWrite: true })),
    });
  }

  if (isStudent(role)) {
    const enrollments = await prisma.classEnrollment.findMany({
      where: { studentId: userId, status: "ENROLLED", class: { deletedAt: null } },
      select: { class: { select: { id: true, name: true } } },
      take: 200,
    });
    return NextResponse.json({
      classes: enrollments.map((e) => ({ id: e.class.id, name: e.class.name, canWrite: false })),
    });
  }

  return NextResponse.json({ classes: [] });
}

