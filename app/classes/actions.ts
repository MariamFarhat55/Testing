"use server";

import { requireSession } from "@/lib/auth-guards";
import { enrollStudent, redeemClassCode } from "@/lib/classes";
import { prisma } from "@/lib/db";

export async function requestJoinClassAction(classId: number) {
  const session = await requireSession();
  const studentId = parseInt(session.user.id, 10);
  
  if (session.user.role !== "STUDENT") {
    return { success: false, error: "فقط الطلاب يمكنهم طلب الانضمام لفصل." };
  }

  try {
    const existing = await prisma.classEnrollment.findUnique({
      where: { classId_studentId: { classId, studentId } }
    });

    if (!existing) {
      // Request pending
      await enrollStudent(classId, studentId, "PENDING");
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "فشل إرسال الطلب. يرجى المحاولة مرة أخرى." };
  }
}

export async function submitClassCodeAction(classId: number, code: string) {
  const session = await requireSession();
  const studentId = parseInt(session.user.id, 10);

  if (session.user.role !== "STUDENT") {
    return { success: false, error: "فقط الطلاب يمكنهم الانضمام بواسطة كود." };
  }

  // The redeem function validates the code AND checks if it belongs to this classId
  const validCode = await prisma.classJoinCode.findUnique({
    where: { code }
  });

  if (!validCode || validCode.classId !== classId) {
    return { success: false, error: "كود الدخول غير صالح لهذا الفصل." };
  }

  try {
    await redeemClassCode(code, studentId);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "فشل الانضمام. يرجى المحاولة مرة أخرى." };
  }
}
