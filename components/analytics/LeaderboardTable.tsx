"use client";

import TopStudentBadge from "@/components/analytics/TopStudentBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";

type Row = {
  rank: number;
  studentId: number;
  name: string;
  email: string;
  score: {
    quizzes: number;
    assignments: number;
    attendance: number;
    activity: number;
    total: number;
  };
  isTopStudent: boolean;
};

export default function LeaderboardTable({ rows }: { rows: Row[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-[900px] w-full text-right">
          <thead className="bg-zinc-50 border-b">
            <tr className="text-sm text-zinc-700">
              <th className="p-4 font-bold">الترتيب</th>
              <th className="p-4 font-bold">الطالب</th>
              <th className="p-4 font-bold">الإجمالي</th>
              <th className="p-4 font-bold">اختبارات</th>
              <th className="p-4 font-bold">واجبات</th>
              <th className="p-4 font-bold">حضور</th>
              <th className="p-4 font-bold">نشاط</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.studentId}
                className="border-b last:border-none text-sm text-zinc-700 hover:bg-zinc-50/60"
              >
                <td className="p-4 font-black text-zinc-900">#{row.rank}</td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback>
                        {row.name?.trim()?.slice(0, 2) || "ST"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-zinc-900 truncate">
                          {row.name}
                        </p>
                        {row.isTopStudent ? <TopStudentBadge /> : null}
                      </div>
                      <p className="text-xs text-zinc-500 truncate" dir="ltr">
                        {row.email}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-4 font-bold text-zinc-900">
                  {row.score.total}
                </td>
                <td className="p-4">{row.score.quizzes}</td>
                <td className="p-4">{row.score.assignments}</td>
                <td className="p-4">{row.score.attendance}</td>
                <td className="p-4">{row.score.activity}</td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-zinc-500">
                  لا يوجد طلاب بعد.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

