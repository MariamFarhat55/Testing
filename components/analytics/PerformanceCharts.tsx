"use client";

import { useEffect, useState } from "react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";

type ProgressPoint = { weekStart: string; total: number };

export function ProgressLineChart({
  title,
  points,
}: {
  title: string;
  points: ProgressPoint[];
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);


  return (
    <Card className="p-4">
      <h3 className="font-bold text-zinc-900 mb-3">{title}</h3>
      <div className="h-72">
        {!mounted ? null : !points?.length ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            No Data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="weekStart" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="total" stroke="#2563eb" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

type BarRow = { name: string; total: number };

export function LeaderboardBarChart({
  title,
  rows,
  color = "#16a34a",
  description = "يعرض الطلاب حسب الدرجة الإجمالية.",
}: {
  title: string;
  rows: BarRow[];
  color?: string;
  description?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);


  return (
    <Card className="p-4">
      <h3 className="font-bold text-zinc-900 mb-3">{title}</h3>
      <div className="h-72">
        {!mounted ? null : !rows?.length ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            No Data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" hide />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="total" fill={color} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        {description}
      </p>
    </Card>
  );
}

export function ClassPerformanceBarChart({
  title,
  rows,
}: {
  title: string;
  rows: { className: string; avgScore: number }[];
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);


  return (
    <Card className="p-4">
      <h3 className="font-bold text-zinc-900 mb-3">{title}</h3>
      <div className="h-72">
        {!mounted ? null : !rows?.length ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-500">
            No Data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="className" hide />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="avgScore" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        يعرض متوسط درجات الفصول.
      </p>
    </Card>
  );
}

