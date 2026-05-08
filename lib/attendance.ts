import { prisma } from "@/lib/db";
import type { AttendanceStatus } from "@prisma/client";
import { consumeSession } from "./sessions";

export async function listAttendanceForDate(classId: number, date: Date) {
  return prisma.attendanceRecord.findMany({
    where: { classId, date },
    include: { student: { select: { id: true, name: true, email: true } } },
    orderBy: { student: { name: "asc" } },
  });
}

export async function upsertAttendanceRecord(input: {
  classId: number;
  studentId: number;
  date: Date;
  status: AttendanceStatus;
}) {
  const record = await prisma.attendanceRecord.upsert({
    where: {
      classId_studentId_date: {
        classId: input.classId,
        studentId: input.studentId,
        date: input.date,
      },
    },
    update: { status: input.status },
    create: {
      classId: input.classId,
      studentId: input.studentId,
      date: input.date,
      status: input.status,
    },
  });

  // Consume session if status is PRESENT
  if (input.status === "PRESENT") {
    try {
      // Find a calendar event for this class on this date if possible to avoid double consumption
      const startOfDay = new Date(input.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(input.date);
      endOfDay.setHours(23, 59, 59, 999);

      const event = await prisma.academicCalendarEvent.findFirst({
        where: {
          classId: input.classId,
          startAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
          deletedAt: null,
        },
      });

      await consumeSession(input.studentId, event?.id, `Attendance for class ${input.classId} on ${input.date.toLocaleDateString()}`);
    } catch (error) {
      console.error("[ATTENDANCE] Failed to consume session:", error);
      // We don't throw here to avoid breaking the attendance update if session system fails
    }
  }

  return record;
}

