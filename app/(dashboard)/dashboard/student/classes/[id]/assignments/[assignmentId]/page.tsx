import { requireStudentSession } from "@/lib/auth-guards";
import { getAssignments, getStudentSubmissions, submitAssignment } from "@/lib/classes";
import { prisma } from "@/lib/db";
import { logStudentActivity } from "@/lib/student-activity";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export default async function StudentAssignmentSubmitPage(props: { params: Promise<{ id: string, assignmentId: string }> }) {
  const params = await props.params;
  const session = await requireStudentSession();

  const classId = parseInt(params.id, 10);
  const assignmentId = parseInt(params.assignmentId, 10);

  const assignment = await prisma.classAssignment.findUnique({
    where: { id: assignmentId }
  });

  if (!assignment || assignment.classId !== classId) notFound();

  // Check if already submitted
  const submissions = await getStudentSubmissions(parseInt(session.user.id, 10), classId);
  const existingSub = submissions.find(s => s.assignmentId === assignmentId);

  if (existingSub) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-green-50 border border-green-200 p-6 rounded-2xl text-center">
          <h1 className="text-xl font-bold text-green-800 mb-2">تم التسليم مسبقاً</h1>
          <p className="text-green-700">لقد قمت بتسليم هذا الواجب.</p>
          <a href={`/dashboard/student/classes/${classId}`} className="inline-block mt-4 text-blue-600 font-bold underline">العودة للفصل</a>
        </div>
      </div>
    );
  }

  async function submitAction(formData: FormData) {
    "use server";
    // Usually file upload logic goes here, setting it as fileUrl
    const fileUrl = formData.get("fileUrl") as string; 
    
    await submitAssignment({
      assignmentId,
      studentId: parseInt(session.user.id, 10),
      fileUrl
    });

    await logStudentActivity({
      classId,
      studentId: parseInt(session.user.id, 10),
      type: "SUBMIT_ASSIGNMENT",
      points: 2,
      metadata: { assignmentId },
    });

    revalidatePath(`/dashboard/student/classes/${classId}`);
    redirect(`/dashboard/student/classes/${classId}`);
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">تقديم الواجب: {assignment.title}</h1>
      <p className="text-gray-600 mb-6">{assignment.description}</p>
      
      <form action={submitAction} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">رابط ملف الحل (PDF/صورة)</label>
          <input name="fileUrl" type="url" placeholder="https://..." className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500" dir="ltr" />
          <p className="text-xs text-gray-400 mt-1">ارفع الملف على جوجل درايف وضعه هنا ، أو سيتوفر خيار الرفع قريباً.</p>
        </div>

        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition-colors">
          تأكيد التسليم
        </button>
      </form>
    </div>
  );
}
