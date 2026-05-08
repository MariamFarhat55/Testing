import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

export type ClassStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type ClassInput = {
  name: string;
  description?: string;
  teacherId: number;
  meetingLink?: string;
  requiresCode?: boolean;
  status?: ClassStatus;
};

// ----------------------------------------------------
// 1. Classes
// ----------------------------------------------------

export async function createClass(input: ClassInput) {
  const cls = await prisma.class.create({
    data: {
      name: input.name,
      description: input.description,
      teacherId: input.teacherId,
      meetingLink: input.meetingLink,
      requiresCode: input.requiresCode,
      status: input.status,
    },
  });
  return cls;
}

export async function deleteClass(id: number) {
  return prisma.class.update({
    where: { id },
    data: { deletedAt: new Date() }
  });
}

export async function updateClass(id: number, input: Partial<ClassInput>) {
  return prisma.class.update({
    where: { id },
    data: input,
  });
}

export async function getClassById(id: number) {
  return prisma.class.findFirst({
    where: { id, deletedAt: null },
    include: {
      teacher: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function listClasses(params?: { teacherId?: number }) {
  const where: Prisma.ClassWhereInput = { deletedAt: null };
  if (params?.teacherId) {
    where.teacherId = params.teacherId;
  }
  return prisma.class.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { teacher: { select: { name: true } } },
  });
}

/** Lightweight list for dropdowns: returns only id + name. */
export async function listClassOptions(params?: { teacherId?: number }) {
  const where: Prisma.ClassWhereInput = { deletedAt: null };
  if (params?.teacherId) {
    where.teacherId = params.teacherId;
  }
  return prisma.class.findMany({
    where,
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function softDeleteClass(id: number) {
  return prisma.class.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

// ----------------------------------------------------
// 2. Enrollments
// ----------------------------------------------------

export async function enrollStudent(classId: number, studentId: number, status: string = "ENROLLED") {
  return prisma.classEnrollment.create({
    data: {
      classId,
      studentId,
      status,
    },
  });
}

// ---- Join Codes & Requests ----

export async function generateClassCodes(classId: number, count: number) {
  const codes = Array.from({ length: count }).map(() => {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  });

  return prisma.classJoinCode.createMany({
    data: codes.map(c => ({ code: c, classId }))
  });
}

export async function getClassCodes(classId: number) {
  return prisma.classJoinCode.findMany({
    where: { classId },
    include: { usedBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" }
  });
}

export async function redeemClassCode(code: string, studentId: number) {
  const joinCode = await prisma.classJoinCode.findUnique({ where: { code } });
  if (!joinCode || joinCode.isUsed) throw new Error("كود غير صالح أو مستخدم مسبقاً.");

  // Mark used
  await prisma.classJoinCode.update({
    where: { id: joinCode.id },
    data: { isUsed: true, usedById: studentId, usedAt: new Date() }
  });

  // Enroll
  const existing = await prisma.classEnrollment.findUnique({
    where: { classId_studentId: { classId: joinCode.classId, studentId } }
  });

  if (existing) {
    if (existing.status !== "ENROLLED") {
      await prisma.classEnrollment.update({
        where: { id: existing.id },
        data: { status: "ENROLLED" }
      });
    }
  } else {
    await enrollStudent(joinCode.classId, studentId, "ENROLLED");
  }
  return joinCode.classId;
}

export async function updateEnrollmentStatus(id: number, status: "ENROLLED" | "REJECTED") {
  return prisma.classEnrollment.update({
    where: { id },
    data: { status }
  });
}

export async function getEnrollmentsForClass(classId: number) {
  return prisma.classEnrollment.findMany({
    where: { classId },
    include: {
      student: { 
        select: { 
          id: true, 
          name: true, 
          email: true,
          studentSession: {
            select: { remaining: true }
          }
        } 
      },
    },
    orderBy: { student: { name: "asc" } },
  });
}

export async function getStudentClasses(studentId: number) {
  return prisma.classEnrollment.findMany({
    where: { studentId, status: "ENROLLED", class: { deletedAt: null } },
    include: {
      class: {
        include: { teacher: { select: { name: true } } },
      },
    },
  });
}

export async function updateEnrollmentNotes(
  id: number,
  notes: string,
  performanceIndicator?: string
) {
  return prisma.classEnrollment.update({
    where: { id },
    data: { teacherNotes: notes, performanceIndicator },
  });
}

// ----------------------------------------------------
// 3. Recorded Lessons
// ----------------------------------------------------

export async function addRecordedLesson(data: {
  classId: number;
  title: string;
  videoUrl: string;
  description?: string;
  order?: number;
}) {
  return prisma.recordedLesson.create({
    data,
  });
}

export async function getRecordedLessons(classId: number) {
  return prisma.recordedLesson.findMany({
    where: { classId, deletedAt: null },
    orderBy: { order: "asc" },
  });
}

export async function softDeleteLesson(id: number) {
  return prisma.recordedLesson.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

// ----------------------------------------------------
// 4. Assignments & Submissions
// ----------------------------------------------------

export async function createAssignment(data: {
  classId: number;
  title: string;
  description?: string;
  dueDate?: Date;
}) {
  return prisma.classAssignment.create({ data });
}

export async function getAssignments(classId: number) {
  return prisma.classAssignment.findMany({
    where: { classId },
    orderBy: { createdAt: "desc" },
  });
}

export async function submitAssignment(data: {
  assignmentId: number;
  studentId: number;
  fileUrl?: string;
}) {
  return prisma.studentSubmission.create({
    data,
  });
}

export async function updateSubmissionGrade(
  id: number,
  grade: string,
  teacherNotes?: string
) {
  return prisma.studentSubmission.update({
    where: { id },
    data: { grade, teacherNotes },
  });
}

export async function getSubmissionsForAssignment(assignmentId: number) {
  return prisma.studentSubmission.findMany({
    where: { assignmentId },
    include: {
      student: { select: { id: true, name: true } },
    },
    orderBy: { submittedAt: "desc" },
  });
}

export async function getStudentSubmissions(studentId: number, classId?: number) {
  const where: Prisma.StudentSubmissionWhereInput = { studentId };
  if (classId) {
    where.assignment = { classId };
  }
  return prisma.studentSubmission.findMany({
    where,
    include: {
      assignment: true,
    },
    orderBy: { submittedAt: "desc" },
  });
}
