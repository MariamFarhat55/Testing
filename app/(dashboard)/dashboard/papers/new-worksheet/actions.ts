"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { r2Put } from "@/lib/r2";
import { requireAdminSession } from "@/lib/auth-guards";
import { slugify } from "@/lib/slugs";

const MAX_PDF_SIZE = 25 * 1024 * 1024;
const ERROR_URL = "/dashboard/papers/new-worksheet";

function errorRedirect(msg: string): never {
  redirect(`${ERROR_URL}?error=${encodeURIComponent(msg)}`);
}

async function generateUniqueSlug(title: string): Promise<string> {
  const { prisma } = await import("@/lib/db");
  const base = slugify(title);
  let slug = base;
  let n = 1;
  while (await prisma.paper.count({ where: { slug } })) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

export async function createWorksheetAction(formData: FormData): Promise<void> {
  await requireAdminSession();

  const title = (formData.get("title") as string)?.trim();
  const subject = (formData.get("subject") as string)?.trim();
  const classIdStr = (formData.get("classId") as string)?.trim();
  const semester = (formData.get("semester") as string)?.trim();
  const file = formData.get("pdfFile") as File | null;

  // Validate required fields
  const missing: string[] = [];
  if (!title) missing.push("اسم ورقة العمل");
  if (!subject) missing.push("المادة");
  if (!classIdStr) missing.push("الصف الدراسي / الفصل");
  if (!semester) missing.push("الفصل الدراسي");
  if (!file || !file.name) missing.push("ملف PDF");
  if (missing.length > 0) {
    errorRedirect(`يرجى ملء الحقول التالية: ${missing.join("، ")}`);
  }

  const classId = parseInt(classIdStr!, 10);
  if (isNaN(classId) || classId <= 0) {
    errorRedirect("الصف الدراسي المحدد غير صالح.");
  }

  if (file!.size > MAX_PDF_SIZE) {
    errorRedirect("حجم الملف كبير جداً. الحد الأقصى 25MB.");
  }

  // Resolve class name (used as grade label for display + filtering)
  const { prisma } = await import("@/lib/db");
  const classRecord = await prisma.class.findFirst({
    where: { id: classId, deletedAt: null },
    select: { name: true },
  });
  if (!classRecord) {
    errorRedirect("الصف الدراسي المحدد غير موجود.");
  }

  // Upload PDF
  let fileUrl = "";
  try {
    const safeTitle = title!.replace(/[^\u0600-\u06FFa-zA-Z0-9\s-]/g, "").trim();
    const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fileName = `papers/${uniquePart}-${safeTitle.slice(0, 40)}.pdf`;
    fileUrl = await r2Put(fileName, file!, "application/pdf");
  } catch {
    errorRedirect("تعذر رفع الملف. يرجى المحاولة مرة أخرى.");
  }

  // Create Paper record, linking to the Class
  try {
    const slug = await generateUniqueSlug(title!);
    await prisma.paper.create({
      data: {
        title: title!,
        subject: subject!,
        // grade & stage store the class name so the user-facing filter still works
        grade: classRecord!.name,
        stage: classRecord!.name,
        semester: semester!,
        fileUrl,
        slug,
        status: "PUBLISHED",
        classId,
      },
    });
  } catch {
    errorRedirect("تعذر حفظ ورقة العمل في قاعدة البيانات.");
  }

  revalidatePath("/dashboard/papers");
  revalidatePath("/papers");
  redirect("/dashboard/papers?success=created");
}
