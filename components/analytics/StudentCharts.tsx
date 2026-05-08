"use client";

import {
  ClassPerformanceBarChart,
  LeaderboardBarChart,
  ProgressLineChart,
} from "@/components/analytics/PerformanceCharts";
import StudentHeatmap from "@/components/analytics/StudentHeatmap";

export type StudentChartsProps = {
  progressData: { weekStart: string; total: number }[];
  topStudents: { name: string; total: number }[];
  strugglingStudents: { name: string; total: number }[];
  classPerformance: { className: string; avgScore: number }[];
  allStudents: { studentId: number; name: string; total: number }[];
};

export default function StudentCharts({
  progressData,
  topStudents,
  strugglingStudents,
  classPerformance,
  allStudents,
}: StudentChartsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ProgressLineChart
          title="تقدم الطلاب مع مرور الوقت (آخر 12 أسبوع)"
          points={progressData}
        />
        <ClassPerformanceBarChart
          title="مقارنة أداء الفصول"
          rows={classPerformance}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <LeaderboardBarChart
          title="أفضل الطلاب أداءً"
          rows={topStudents}
          color="#16a34a"
          description="يعرض أعلى الطلاب أداءً بناءً على نشاطهم ودرجاتهم."
        />
        <LeaderboardBarChart
          title="الطلاب الذين يواجهون صعوبات"
          rows={strugglingStudents}
          color="#e11d48"
          description="الطلاب الذين يحتاجون إلى دعم إضافي (أقل من 50 نقطة)."
        />
      </div>

      <StudentHeatmap rows={allStudents} />
    </div>
  );
}

