import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AssignmentTypeSwitcher from "./AssignmentTypeSwitcher";

export default async function NewAssignmentPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const classId = parseInt(params.id, 10);
  const session = await requireTeacherOrAdminSession();

  const cls = await prisma.class.findUnique({
    where: { id: classId }
  });

  if (!cls) notFound();

  // Protect route
  if (session.user.role === "TEACHER" && cls.teacherId !== parseInt(session.user.id, 10)) {
    notFound();
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <Link href={`/dashboard/classes/${classId}?tab=assignments`} className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-bold mb-4">
        <ArrowRight className="h-4 w-4" /> العودة للفصل
      </Link>
      
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">إضافة واجب لـ "{cls.name}"</h1>
        <p className="text-gray-500 mb-8 mt-1">قم باختيار طريقة إضافة الواجب المناسبة لك وللطلاب.</p>
        
        <AssignmentTypeSwitcher classId={classId} />
      </div>
    </div>
  );
}
