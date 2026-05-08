import { requireStudentSession } from "@/lib/auth-guards";
import { 
  getClassById, 
  getRecordedLessons, 
  getAssignments,
  getStudentSubmissions 
} from "@/lib/classes";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { FileText } from "lucide-react";

export default async function StudentClassDetailsPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await requireStudentSession();

  const classId = parseInt(params.id, 10);
  const cls = await getClassById(classId);

  if (!cls) notFound();

  // Verify enrollment
  const enrollment = await prisma.classEnrollment.findUnique({
    where: { classId_studentId: { classId, studentId: parseInt(session.user.id, 10) } }
  });

  if (!enrollment || enrollment.status !== "ENROLLED") {
    notFound();
  }

  const lessons = await getRecordedLessons(classId);
  const assignments = await getAssignments(classId);
  const submissions = await getStudentSubmissions(parseInt(session.user.id, 10), classId);
  
  const books = await prisma.book.findMany({ where: { classId, deletedAt: null } });
  const papers = await prisma.paper.findMany({ where: { classId, deletedAt: null } });
  const quizzes = await prisma.quiz.findMany({ where: { classId, deletedAt: null } });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-8 rounded-3xl shadow-lg relative overflow-hidden text-white">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-2">{cls.name}</h1>
          <p className="text-blue-100 mb-4">{cls.description}</p>
          <div className="flex items-center gap-4 text-sm font-medium">
            <span className="bg-white/20 px-3 py-1 rounded-full">المعلم: {cls.teacher.name}</span>
            {cls.meetingLink && (
              <a href={cls.meetingLink} target="_blank" className="bg-green-500 hover:bg-green-600 px-4 py-2 rounded-full transition-colors">دخول الميتينج المباشر</a>
            )}
            <Link
              href={`/dashboard/student/classes/${classId}/analytics`}
              className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-full transition-colors"
            >
              لوحة الأداء
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content: Lessons & Resources */}
        <div className="lg:col-span-2 space-y-8">
          
          <section>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <span className="text-blue-600">▶</span> الحصص المسجلة
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lessons.length === 0 && <p className="text-gray-500 p-4 bg-gray-50 rounded-xl border">لا توجد حصص مسجلة</p>}
              {lessons.map(l => (
                <div key={l.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                  <h3 className="font-bold text-lg mb-1">{l.title}</h3>
                  <p className="text-sm text-gray-500 mb-4">{l.description}</p>
                  <a href={l.videoUrl} target="_blank" className="inline-flex w-full justify-center bg-red-50 hover:bg-red-100 text-red-600 font-bold py-2 rounded-xl transition-colors">مشاهدة التسجيل</a>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <span className="text-green-600">📚</span> أوراق العمل والملازم
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {books.map(b => (
                 <a key={b.id} href={`/books/d/${b.id}`} className="bg-white p-4 rounded-xl shadow-sm border hover:border-blue-500 transition-colors flex items-center gap-3">
                   <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center font-bold">م</div>
                   <h3 className="font-bold flex-1">{b.title}</h3>
                 </a>
              ))}
              {papers.map(p => (
                 <a key={p.id} href={`/papers/d/${p.id}`} className="bg-white p-4 rounded-xl shadow-sm border hover:border-green-500 transition-colors flex items-center gap-3">
                   <div className="w-10 h-10 bg-green-100 text-green-600 rounded-lg flex items-center justify-center font-bold">و</div>
                   <h3 className="font-bold flex-1">{p.title}</h3>
                 </a>
              ))}
              {quizzes.map(q => (
                 <a key={q.id} href={`/quiz/${q.id}`} className="bg-white p-4 rounded-xl shadow-sm border hover:border-purple-500 transition-colors flex items-center gap-3">
                   <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center font-bold">خ</div>
                   <h3 className="font-bold flex-1">{q.title}</h3>
                 </a>
              ))}
              {books.length === 0 && papers.length === 0 && quizzes.length === 0 && <p className="text-gray-500 col-span-full">لا توجد مصادر مخصصة</p>}
            </div>
          </section>

        </div>

        {/* Sidebar: Personal Space & Assignments */}
        <div className="space-y-6">
          
          <div className="bg-purple-50 p-6 rounded-2xl border border-purple-100 shadow-sm relative">
            <h2 className="text-lg font-bold text-purple-900 mb-4 border-b border-purple-200 pb-2">📂 ملاحظات المعلم (خاص بك)</h2>
            {enrollment.teacherNotes ? (
              <p className="text-purple-800 whitespace-pre-wrap">{enrollment.teacherNotes}</p>
            ) : (
              <p className="text-purple-400/80 text-sm">لا توجد ملاحظات من المعلم حالياً.</p>
            )}
            
            {enrollment.performanceIndicator && (
              <div className="mt-4 pt-4 border-t border-purple-200">
                <span className="text-sm font-bold text-purple-700 block mb-1">مؤشر أدائك العام:</span>
                <span className="text-2xl font-black text-purple-900">{enrollment.performanceIndicator}</span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-xl font-bold mb-4">الواجبات والتسليمات</h2>
            <div className="space-y-4">
              {assignments.map((a: any) => {
                const sub = submissions.find(s => s.assignmentId === a.id);
                return (
                  <div key={a.id} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold">{a.title}</h3>
                      {a.type === "PDF" && (
                        <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                          <FileText className="h-3 w-3" /> PDF
                        </span>
                      )}
                    </div>
                    {a.dueDate && <p className="text-xs text-gray-500 mb-3">تاريخ التسليم: {a.dueDate.toLocaleDateString()}</p>}
                    
                    {a.type === "PDF" && a.fileUrl && (
                      <a 
                        href={a.fileUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block w-full text-center bg-blue-100 hover:bg-blue-200 text-blue-700 font-medium py-2 rounded-lg text-sm transition-colors mb-3"
                      >
                        تحميل ملف الواجب
                      </a>
                    )}
                    
                    {sub ? (
                      <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                        <p className="text-sm font-medium text-green-700 mb-1">✓ تم التسليم</p>
                        {sub.grade && <p className="text-sm font-bold text-green-900">الدرجة: {sub.grade}</p>}
                        {sub.teacherNotes && <p className="text-xs mt-2 text-green-800 truncate">ملاحظة: {sub.teacherNotes}</p>}
                      </div>
                    ) : (
                      <Link href={`/dashboard/student/classes/${classId}/assignments/${a.id}`} className="block w-full text-center bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 rounded-lg text-sm transition-colors">
                        تقديم الواجب
                      </Link>
                    )}
                  </div>
                );
              })}
              {assignments.length === 0 && <p className="text-gray-500 text-sm">لا توجد واجبات حالياً</p>}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
