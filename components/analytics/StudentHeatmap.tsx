"use client";

import { Card } from "@/components/ui/card";

type HeatRow = {
  studentId: number;
  name: string;
  total: number;
};

function bucket(total: number): { label: string; className: string } {
  if (total >= 75) return { label: "Active", className: "bg-emerald-500" };
  if (total >= 50) return { label: "On track", className: "bg-amber-500" };
  return { label: "Struggling", className: "bg-rose-500" };
}

export default function StudentHeatmap({ rows }: { rows: HeatRow[] }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="font-bold text-zinc-900">
          خريطة توضح النشيطين والطلاب اللي يحتاجون دعم
        </h3>
        <div className="flex items-center gap-3 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            نشطين (75+)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            على المسار الصحيح (50-74)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            يواجه صعوبة (&lt;50)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
        {rows.map((r) => {
          const b = bucket(r.total);
          return (
            <div
              key={r.studentId}
              className="rounded-xl border border-zinc-200 bg-white p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-zinc-900 truncate">
                  {r.name}
                </p>
                <span
                  className={`h-3 w-3 rounded ${b.className}`}
                  title={b.label}
                />
              </div>
              <p className="mt-2 text-xs text-zinc-600">
                Total:{" "}
                <span className="font-semibold text-zinc-900">{r.total}</span>
              </p>
            </div>
          );
        })}
        {!rows.length ? (
          <div className="col-span-full py-10 text-center text-zinc-500">
            لا يوجد طلاب بعد.
          </div>
        ) : null}
      </div>
    </Card>
  );
}

