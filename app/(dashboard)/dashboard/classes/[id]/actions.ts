"use server";

import { generateClassCodes, updateEnrollmentStatus } from "@/lib/classes";
import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { r2Put } from "@/lib/r2";

export async function generateCodesAction(formData: FormData) {
  const session = await requireTeacherOrAdminSession();
  const classId = parseInt(formData.get("classId") as string, 10);
  const count = parseInt(formData.get("count") as string, 10);

  if (isNaN(classId) || isNaN(count) || count < 1 || count > 100) {
    throw new Error("بيانات غير صالحة");
  }

  // Ensure owner
  if (session.user.role === "TEACHER") {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (cls?.teacherId !== parseInt(session.user.id, 10)) {
      throw new Error("غير مصرح");
    }
  }

  await generateClassCodes(classId, count);
  revalidatePath(`/dashboard/classes/${classId}`);
}

export async function handleEnrollmentAction(formData: FormData) {
  const session = await requireTeacherOrAdminSession();
  const enrollmentId = parseInt(formData.get("enrollmentId") as string, 10);
  const status = formData.get("status") as "ENROLLED" | "REJECTED";
  const classId = parseInt(formData.get("classId") as string, 10);

  if (session.user.role === "TEACHER") {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (cls?.teacherId !== parseInt(session.user.id, 10)) {
      throw new Error("غير مصرح");
    }
  }

  await updateEnrollmentStatus(enrollmentId, status);
  revalidatePath(`/dashboard/classes/${classId}`);
}

export async function addAssignmentAction(formData: FormData) {
  const session = await requireTeacherOrAdminSession();
  const classId = parseInt(formData.get("classId") as string, 10);
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const dueDateStr = formData.get("dueDate") as string;

  if (!title) throw new Error("عنوان الواجب مطلوب");

  let dueDate: Date | undefined;
  if (dueDateStr) {
    dueDate = new Date(dueDateStr);
  }

  if (session.user.role === "TEACHER") {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (cls?.teacherId !== parseInt(session.user.id, 10)) throw new Error("غير مصرح");
  }

  await prisma.classAssignment.create({
    data: {
      classId,
      type: "MANUAL",
      title,
      description,
      dueDate
    } as any
  });

  revalidatePath(`/dashboard/classes/${classId}`);
  revalidatePath("/dashboard/calendar");
}

export async function addPdfAssignmentAction(formData: FormData) {
  const session = await requireTeacherOrAdminSession();
  const classId = parseInt(formData.get("classId") as string, 10);
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const dueDateStr = formData.get("dueDate") as string;
  const file = formData.get("file") as File;

  if (!title) throw new Error("عنوان الواجب مطلوب");
  if (!file || file.size === 0) throw new Error("ملف الـ PDF مطلوب");
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("يجب أن يكون الملف بصيغة PDF فقط");
  }
  
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) throw new Error("حجم الملف يجب ألا يتجاوز 10 ميغابايت");

  let dueDate: Date | undefined;
  if (dueDateStr) {
    dueDate = new Date(dueDateStr);
  }

  if (session.user.role === "TEACHER") {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (cls?.teacherId !== parseInt(session.user.id, 10)) throw new Error("غير مصرح");
  }

  // Upload to R2
  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const cleanName = file.name.replace(/[^a-zA-Z0-9_\-\.]/g, "");
  const key = `class-assignments/${classId}/${uniqueId}-${cleanName}`;
  
  const fileUrl = await r2Put(key, file, "application/pdf");

  await prisma.classAssignment.create({
    data: {
      classId,
      type: "PDF",
      title,
      description,
      dueDate,
      fileUrl,
      fileName: file.name,
      fileSize: file.size,
      fileMimeType: "application/pdf"
    } as any
  });

  revalidatePath(`/dashboard/classes/${classId}`);
  revalidatePath("/dashboard/calendar");
}

export async function addLessonAction(formData: FormData) {
  const session = await requireTeacherOrAdminSession();
  const classId = parseInt(formData.get("classId") as string, 10);
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const videoUrl = formData.get("videoUrl") as string;

  if (!title || !videoUrl) throw new Error("العنوان ورابط الفيديو مطلوبان");

  if (session.user.role === "TEACHER") {
    const cls = await prisma.class.findUnique({ where: { id: classId } });
    if (cls?.teacherId !== parseInt(session.user.id, 10)) throw new Error("غير مصرح");
  }

  await prisma.recordedLesson.create({
    data: {
      classId,
      title,
      description,
      videoUrl
    }
  });

  revalidatePath(`/dashboard/classes/${classId}`);
}
