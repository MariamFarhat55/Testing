import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const role = session.user.role;

  // ── Admin: return every non-deleted class ──────────────────────────────────
  if (isAdmin(role)) {
    const classes = await prisma.class.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: {
        teacher: { select: { name: true, avatarUrl: true } },
        _count: { select: { enrollments: { where: { status: "ENROLLED" } } } },
      },
    });
    return NextResponse.json({ classes, role: "ADMIN" });
  }

  // ── Student: return only classes they are enrolled in ─────────────────────
  if (role === "STUDENT") {
    const studentId = parseInt(session.user.id, 10);

    const classes = await prisma.class.findMany({
      where: {
        deletedAt: null,
        enrollments: {
          some: { studentId, status: "ENROLLED" },
        },
      },
      include: {
        teacher: { select: { name: true, avatarUrl: true } },
        _count: {
          select: { enrollments: { where: { status: "ENROLLED" } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ classes, role: "STUDENT" });
  }

  // ── Any other role (teacher, etc.) – forbidden ────────────────────────────
  return NextResponse.json({ error: "غير مصرح لهذا الدور" }, { status: 403 });
}
