import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { getSubmissionsForAssignment, updateSubmissionGrade } from "@/lib/classes";
import { prisma } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export default async function GradeAssignmentPage(props: { params: Promise<{ id: string, assignmentId: string }> }) {
  const params = await props.params;
  const session = await requireTeacherOrAdminSession();

  const classId = parseInt(params.id, 10);
  const assignmentId = parseInt(params.assignmentId, 10);

  const assignment = await prisma.classAssignment.findUnique({
    where: { id: assignmentId }
  });

  if (!assignment || assignment.classId !== classId) notFound();

  const submissions = await getSubmissionsForAssignment(assignmentId);

  async function gradeAction(formData: FormData) {
    "use server";
    const subId = parseInt(formData.get("submissionId") as string, 10);
    const grade = formData.get("grade") as string; // Could be a percentage e.g., "95%"
    const teacherNotes = formData.get("teacherNotes") as string;

    if (subId && grade) {
      await updateSubmissionGrade(subId, grade, teacherNotes);
    }
    revalidatePath(`/dashboard/classes/${classId}/assignments/${assignmentId}`);
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold mb-1">تسليمات: {assignment.title}</h1>
          <p className="text-gray-500 text-sm">{assignment.description}</p>
        </div>
        <a href={`/dashboard/classes/${classId}?tab=assignments`} className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-lg font-bold">
          العودة للواجبات
        </a>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4 font-bold text-gray-600">الطالب</th>
              <th className="p-4 font-bold text-gray-600">المرفق (الواجب)</th>
              <th className="p-4 font-bold text-gray-600">التقييم (النسبة %)</th>
              <th className="p-4 font-bold text-gray-600">ملاحظات</th>
              <th className="p-4 font-bold text-gray-600">الإجراء</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map(sub => (
              <tr key={sub.id} className="border-b last:border-b-0">
                <td className="p-4 font-medium">{sub.student.name}</td>
                <td className="p-4">
                  {sub.fileUrl ? (
                    <a href={sub.fileUrl} target="_blank" className="text-blue-600 underline text-sm">عرض الواجب</a>
                  ) : (
                    <span className="text-gray-400 text-sm">لا يوجد مرفق</span>
                  )}
                </td>
                <td colSpan={3} className="p-4">
                  <form action={gradeAction} className="flex gap-2 w-full">
                    <input type="hidden" name="submissionId" value={sub.id} />
                    <input 
                      type="text" 
                      name="grade" 
                      defaultValue={sub.grade || ""} 
                      placeholder="مثال: 95%" 
                      required 
                      className="w-24 p-2 border rounded border-gray-300 text-sm focus:ring-2 focus:ring-blue-500" 
                    />
                    <input 
                      type="text" 
                      name="teacherNotes" 
                      defaultValue={sub.teacherNotes || ""} 
                      placeholder="ملاحظات..." 
                      className="flex-1 p-2 border rounded border-gray-300 text-sm focus:ring-2 focus:ring-blue-500" 
                    />
                    <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-bold text-sm">
                      حفظ التقييم
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {submissions.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-gray-500">لم يقم أحد بالتسليم بعد.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
