"use server";

import { prisma } from "@/lib/db";
import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { revalidatePath } from "next/cache";

export async function markAttendanceAction(studentId: number, classId: number, date: Date = new Date()) {
  const session = await requireTeacherOrAdminSession();
  
  // 1. Validate permissions
  if (session.user.role === "TEACHER") {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (cls?.teacherId !== parseInt(session.user.id, 10)) {
      return { success: false, error: "غير مصرح لك بتسجيل حضور لهذا الفصل" };
    }
  }

  // Normalize date to start of day (00:00:00) to ensure unique daily record
  const attendanceDate = new Date(date);
  attendanceDate.setHours(0, 0, 0, 0);

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 2. Check student balance
      const studentSession = await tx.studentSession.findUnique({
        where: { studentId },
      });

      if (!studentSession || studentSession.remaining <= 0) {
        throw new Error("لا يوجد رصيد كافٍ للطالب لتسجيل الحضور");
      }

      // 3. Check if attendance already exists for today
      const existingAttendance = await tx.attendanceRecord.findUnique({
        where: {
          classId_studentId_date: {
            classId,
            studentId,
            date: attendanceDate,
          },
        },
      });

      if (existingAttendance) {
        throw new Error("تم تسجيل حضور هذا الطالب بالفعل لهذا اليوم");
      }

      // 4. Create attendance record
      const attendance = await tx.attendanceRecord.create({
        data: {
          classId,
          studentId,
          date: attendanceDate,
          status: "PRESENT",
        },
      });

      // 5. Decrement balance
      await tx.studentSession.update({
        where: { studentId },
        data: {
          remaining: { decrement: 1 },
        },
      });

      // 6. Log session consumption
      await tx.sessionLog.create({
        data: {
          studentId,
          action: "CONSUME",
          amount: 1,
          notes: `حضور فصل (ID: ${classId}) في ${attendanceDate.toLocaleDateString('ar-EG')}`,
        },
      });

      return attendance;
    });

    revalidatePath(`/dashboard/classes/${classId}`);
    return { success: true, data: result };
  } catch (error: any) {
    console.error("[MARK_ATTENDANCE_ERROR]", error);
    return { success: false, error: error.message || "حدث خطأ أثناء تسجيل الحضور" };
  }
}
