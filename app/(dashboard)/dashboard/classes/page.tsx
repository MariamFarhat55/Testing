import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { listClasses } from "@/lib/classes";
import Link from "next/link";
import { deleteClassAction } from "./actions";
import { Trash2 } from "lucide-react";

export default async function ClassesPage() {
  const session = await requireTeacherOrAdminSession();

  // If Admin, see all classes. If teacher, see their own.
  const classes = await listClasses(session.user.role === "ADMIN" ? undefined : { teacherId: parseInt(session.user.id, 10) });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">إدارة الفصول</h1>
          <p className="text-gray-500 mt-1">تتبع الطلاب والمحتويات الخاصة بكل فصل</p>
        </div>
        <Link
          href="/dashboard/classes/new"
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg"
        >
          + إضافة فصل جديد
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            <p className="text-gray-500">لا توجد فصول حالياً.</p>
          </div>
        ) : (
          classes.map((cls) => (
            <div key={cls.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-2 h-full bg-blue-500 rounded-r-2xl"></div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">{cls.name}</h3>
              <p className="text-sm text-gray-500 mb-4">بواسطة: {cls.teacher.name}</p>

              <div className="text-sm text-gray-600 mb-6 bg-blue-50/50 p-3 rounded-lg">
                <span className="font-semibold text-blue-700">الانضمام بكود: </span>
                {cls.requiresCode ? "نعم" : "لا"}
              </div>

              <div className="flex gap-2">
                <Link
                  href={`/dashboard/classes/${cls.id}`}
                  className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-800 text-center py-2 rounded-lg font-medium transition-colors"
                >
                  إدارة الفصل
                </Link>
                {cls.meetingLink && (
                  <a
                    href={cls.meetingLink}
                    target="_blank"
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white text-center py-2 rounded-lg font-medium transition-colors"
                  >
                    رابط الميتينج
                  </a>
                )}

                <form action={deleteClassAction}>
                  <input type="hidden" name="id" value={cls.id} />
                  <button type="submit" className="bg-red-50 hover:bg-red-100 text-red-600 p-2.5 rounded-lg transition-colors border border-red-100">
                    <Trash2 className="h-5 w-5" />
                  </button>
                </form>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
