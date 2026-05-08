import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { createClass } from "@/lib/classes";
import { revalidatePath } from "next/cache";

export default async function NewClassPage() {
  const session = await requireTeacherOrAdminSession();
  const isAdmin = session.user.role === "ADMIN";

  // Admin can select any teacher. Teacher is locked to themselves.
  const teachers = isAdmin 
    ? await prisma.user.findMany({ where: { role: "TEACHER", deletedAt: null } })
    : [];

  async function createClassAction(formData: FormData) {
    "use server";
    const session = await requireTeacherOrAdminSession();
    const isAdmin = session.user.role === "ADMIN";

    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    const meetingLink = formData.get("meetingLink") as string;
    const requiresCode = formData.get("requiresCode") === "on";
    
    // Determine teacherId: Admin uses form, Teacher uses their own session ID
    let teacherId: number;
    if (isAdmin) {
      teacherId = parseInt(formData.get("teacherId") as string, 10);
    } else {
      teacherId = parseInt(session.user.id, 10);
    }

    if (!teacherId) {
      throw new Error("يجب تحديد معلم للفصل");
    }

    console.log(`[DEBUG] Creating class: ${name} for teacherId: ${teacherId} by ${session.user.role}`);

    try {
      const newClass = await createClass({
        name,
        description,
        meetingLink,
        requiresCode,
        teacherId,
      });
      console.log(`[DEBUG] Class created successfully: ID ${newClass.id}`);
    } catch (error) {
      console.error(`[ERROR] Failed to create class:`, error);
      throw error;
    }

    revalidatePath("/dashboard/classes");
    redirect("/dashboard/classes");
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">إضافة فصل جديد</h1>
      <form action={createClassAction} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        
        {isAdmin ? (
          <div>
            <label className="block text-sm font-medium mb-1">المعلم المسؤول</label>
            <select name="teacherId" required className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
              <option value="">اختر معلماً...</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 mb-4">
            <p className="text-sm text-blue-800">سيتم إنشاء الفصل وتعيينك كمعلم مسؤول عنه تلقائياً.</p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">اسم الفصل (مثال: لغتي A1)</label>
          <input name="name" type="text" required className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">وصف أو ملاحظات</label>
          <textarea name="description" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"></textarea>
        </div>

        <div className="flex items-center gap-2">
          <input name="requiresCode" type="checkbox" id="requiresCode" className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
          <label htmlFor="requiresCode" className="block text-sm font-medium">يتطلب الانضمام كود دخول (يتم توليده لاحقاً)</label>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">رابط الميتينج (Zoom/Google Meet) (اختياري)</label>
          <input name="meetingLink" type="url" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500" dir="ltr" />
        </div>

        <div className="pt-4">
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition-colors">
            حفظ الفصل
          </button>
        </div>
      </form>
    </div>
  );
}
