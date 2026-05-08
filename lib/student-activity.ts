import { prisma } from "@/lib/db";
import type { StudentActivityType } from "@prisma/client";

export async function logStudentActivity(input: {
  classId: number;
  studentId: number;
  type: StudentActivityType;
  points?: number;
  metadata?: unknown;
}): Promise<void> {
  await prisma.studentActivityEvent.create({
    data: {
      classId: input.classId,
      studentId: input.studentId,
      type: input.type,
      points: input.points ?? 1,
      metadata: input.metadata ? (input.metadata as object) : undefined,
    },
  });
}

