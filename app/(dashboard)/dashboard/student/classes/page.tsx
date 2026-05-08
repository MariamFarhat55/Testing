import { requireStudentSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import Link from "next/link";
import ClassJoinButton from "@/app/classes/_components/ClassJoinButton";

export default async function StudentClassesPage() {
  const session = await requireStudentSession();
  const studentId = parseInt(session.user.id, 10);

  const classes = await prisma.class.findMany({
    where: {
      deletedAt: null,
      status: "PUBLISHED",
    },
    include: {
      teacher: { select: { name: true } },
      enrollments: {
        where: { studentId },
        select: { status: true, performanceIndicator: true }
      }
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">الفصول الدراسية</h1>
        <p className="text-gray-500">تصفح جميع الفصول المتاحة، وتابع الفصول التي انضممت إليها أو طلبت الانضمام لها.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            <p className="text-gray-500">لا توجد فصول دراسية متاحة حالياً.</p>
          </div>
        ) : (
          classes.map((cls) => {
            const enrollment = cls.enrollments[0];
            const status = enrollment?.status;
            
            return (
              <div key={cls.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col h-full">
                <div className="absolute top-0 right-0 w-2 h-full bg-blue-500"></div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{cls.name}</h3>
                  <p className="text-sm text-gray-500 mb-4">المعلم: {cls.teacher.name}</p>
                  
                  {status === "ENROLLED" && enrollment?.performanceIndicator && (
                    <div className="mb-4">
                      <span className="text-xs text-gray-500">مؤشر الأداء:</span>
                      <div className="font-bold text-blue-600">{enrollment.performanceIndicator}</div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-gray-100">
                  {status === "ENROLLED" ? (
                    <div className="flex gap-2">
                      <Link 
                        href={`/dashboard/student/classes/${cls.id}`}
                        className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-center py-2 rounded-lg font-medium transition-colors border border-blue-200"
                      >
                        الدخول للفصل
                      </Link>
                      {cls.meetingLink && (
                        <a 
                          href={cls.meetingLink}
                          target="_blank"
                          className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center"
                        >
                          ميتينج
                        </a>
                      )}
                    </div>
                  ) : (
                    <ClassJoinButton classId={cls.id} status={status} requiresCode={cls.requiresCode} />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
