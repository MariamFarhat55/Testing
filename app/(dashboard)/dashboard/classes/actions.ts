"use server";

import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { deleteClass } from "@/lib/classes";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

export async function deleteClassAction(formData: FormData) {
  const session = await requireTeacherOrAdminSession();
  const id = parseInt(formData.get("id") as string, 10);

  if (session.user.role === "TEACHER") {
    const cls = await prisma.class.findUnique({ where: { id } });
    if (cls?.teacherId !== parseInt(session.user.id, 10)) {
      throw new Error("غير مصرح");
    }
  }

  await deleteClass(id);
  revalidatePath("/dashboard/classes");
}
