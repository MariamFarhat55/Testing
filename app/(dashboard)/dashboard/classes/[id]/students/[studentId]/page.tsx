import { requireTeacherOrAdminSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assignSessionsToStudent, getStudentRemainingSessions } from "@/lib/sessions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function StudentManagementPage(props: { params: Promise<{ id: string, studentId: string }> }) {
  const params = await props.params;
  const session = await requireTeacherOrAdminSession();
  const classId = parseInt(params.id, 10);
  const studentId = parseInt(params.studentId, 10);

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, name: true, email: true },
  });

  if (!student) {
    notFound();
  }

  const sessionInfo = await getStudentRemainingSessions(studentId);

  async function handleAssignSessions(formData: FormData) {
    "use server";
    const count = parseInt(formData.get("count") as string, 10);
    const notes = formData.get("notes") as string;

    if (isNaN(count) || count < 0) {
      throw new Error("عدد جلسات غير صالح");
    }

    await assignSessionsToStudent(studentId, count, notes);
    revalidatePath(`/dashboard/classes/${classId}/students/${studentId}`);
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{student.name}</h1>
          <p className="text-gray-500">{student.email}</p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current Session Status */}
        <Card>
          <CardHeader>
            <CardTitle>حالة الجلسات الحالية</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <div className="text-6xl font-black text-blue-600">
              {sessionInfo?.remaining ?? 0}
            </div>
            <p className="text-gray-500 mt-2">جلسة متبقية</p>
            <div className="text-sm text-gray-400 mt-1">
              إجمالي الجلسات المخصصة: {sessionInfo?.total ?? 0}
            </div>
          </CardContent>
        </Card>

        {/* Assign Sessions Form */}
        <Card>
          <CardHeader>
            <CardTitle>تخصيص جلسات جديدة</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={handleAssignSessions} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="count">عدد الجلسات</Label>
                <Input
                  id="count"
                  name="count"
                  type="number"
                  placeholder="مثال: 10"
                  required
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">ملاحظات (اختياري)</Label>
                <Input
                  id="notes"
                  name="notes"
                  placeholder="سبب التخصيص..."
                />
              </div>
              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">
                تحديث الرصيد
              </Button>
              <p className="text-[10px] text-gray-400 text-center">
                ملاحظة: سيتم استبدال الرصيد الحالي بالعدد الجديد.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Session Logs (Optional but good for transparency) */}
      <Card>
        <CardHeader>
          <CardTitle>سجل الجلسات</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 border-b">التاريخ</th>
                  <th className="p-3 border-b">النوع</th>
                  <th className="p-3 border-b">المقدار</th>
                  <th className="p-3 border-b">ملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {(await prisma.sessionLog.findMany({
                  where: { studentId },
                  orderBy: { createdAt: "desc" },
                  take: 10,
                })).map((log) => (
                  <tr key={log.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="p-3">{log.createdAt.toLocaleDateString('ar-EG')}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.action === 'ASSIGN' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {log.action === 'ASSIGN' ? 'شحن رصيد' : 'استهلاك'}
                      </span>
                    </td>
                    <td className="p-3 font-mono">{log.amount}</td>
                    <td className="p-3 text-gray-500">{log.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
