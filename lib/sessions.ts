"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

/**
 * Assign or update sessions for a student
 */
export async function assignSessionsToStudent(studentId: number, count: number, notes?: string) {
  console.log(`[SESSION] Assigning ${count} sessions to studentId: ${studentId}`);

  const result = await prisma.$transaction(async (tx) => {
    // 1. Update or Create StudentSession
    const session = await tx.studentSession.upsert({
      where: { studentId },
      update: {
        total: count,
        remaining: count,
      },
      create: {
        studentId,
        total: count,
        remaining: count,
      },
    });

    // 2. Log the action
    await tx.sessionLog.create({
      data: {
        studentId,
        action: "ASSIGN",
        amount: count,
        notes: notes || `Assigned ${count} sessions`,
      },
    });

    return session;
  });

  revalidatePath("/dashboard/student");
  return result;
}

/**
 * Consume one session for a student
 * Prevents double deduction if eventId is provided
 */
export async function consumeSession(studentId: number, eventId?: number, notes?: string) {
  console.log(`[SESSION] Consuming session for studentId: ${studentId}${eventId ? `, eventId: ${eventId}` : ""}`);

  return await prisma.$transaction(async (tx) => {
    // 1. Check for double deduction
    if (eventId) {
      const existingLog = await tx.sessionLog.findFirst({
        where: { studentId, eventId, action: "CONSUME" },
      });
      if (existingLog) {
        console.log(`[SESSION] Session already consumed for eventId: ${eventId}`);
        return null;
      }
    }

    // 2. Get current session
    const session = await tx.studentSession.findUnique({
      where: { studentId },
    });

    if (!session) {
      throw new Error("الطالب ليس لديه جلسات مسجلة.");
    }

    if (session.remaining <= 0) {
      throw new Error("لا توجد جلسات متبقية لهذا الطالب.");
    }

    // 3. Update remaining count
    const updated = await tx.studentSession.update({
      where: { studentId },
      data: {
        remaining: { decrement: 1 },
      },
    });

    // 4. Log the action
    await tx.sessionLog.create({
      data: {
        studentId,
        eventId,
        action: "CONSUME",
        amount: 1,
        notes: notes || "Attendance consumption",
      },
    });

    revalidatePath("/dashboard/student");
    return updated;
  });
}

/**
 * Get remaining sessions for a student
 */
export async function getStudentRemainingSessions(studentId: number) {
  const session = await prisma.studentSession.findUnique({
    where: { studentId },
    select: { remaining: true, total: true },
  });
  return session;
}
