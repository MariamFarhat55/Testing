import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { enrollStudent, getClassById } from "@/lib/classes";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";

export default async function AddStudentToClassPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await requireTeacherOrAdminSession();

  const classId = parseInt(params.id, 10);
  const cls = await getClassById(classId);

  if (!cls) notFound();
  
  if (session.user.role === "TEACHER" && cls.teacherId !== parseInt(session.user.id, 10)) {
    notFound();
  }

  // Get all students
  const students = await prisma.user.findMany({
    where: { role: "STUDENT", deletedAt: null },
    orderBy: { name: "asc" }
  });

  // Get already enrolled to disable their selection
  const enrolledStudents = await prisma.classEnrollment.findMany({
    where: { classId },
    select: { studentId: true }
  });
  const enrolledIds = new Set(enrolledStudents.map(e => e.studentId));

  async function addStudentAction(formData: FormData) {
    "use server";
    const studentId = parseInt(formData.get("studentId") as string, 10);
    if (!studentId) return;

    await enrollStudent(classId, studentId);

    revalidatePath(`/dashboard/classes/${classId}`);
    redirect(`/dashboard/classes/${classId}?tab=students`);
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">إضافة طالب إلى فصل: {cls.name}</h1>
      <form action={addStudentAction} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        
        <div>
          <label className="block text-sm font-medium mb-1">اختر الطالب (يجب أن يكون لديه حساب)</label>
          <select name="studentId" required className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
            <option value="">بحث واختيار الطالب...</option>
            {students.map(s => {
              const matches = enrolledIds.has(s.id);
              return (
                <option key={s.id} value={s.id} disabled={matches}>
                  {s.name} - {s.email} {matches ? "(مسجل مسبقاً)" : ""}
                </option>
              );
            })}
          </select>
        </div>

        <div className="pt-4 flex gap-2">
          <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition-colors">
            إضافة الطالب
          </button>
          <a href={`/dashboard/classes/${classId}?tab=students`} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 py-3 rounded-lg font-bold transition-colors text-center">
            تراجع ومقاطعة
          </a>
        </div>
      </form>
    </div>
  );
}
