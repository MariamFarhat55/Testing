"use client";

import { useEffect, useState } from "react";
import {
  BookOpenText,
  BrainCircuit,
  Download,
  FileText,
  GraduationCap,
  Users,
} from "lucide-react";

import { getVisitorStats, incrementVisitorCount } from "@/lib/visits";
import type { HomepageMetrics } from "@/lib/home";

interface VisitorStats {
  thisMonth?: {
    totalVisits?: number;
  };
  allTime?: {
    totalVisits?: number;
  };
}

type StatsProps = {
  metrics: HomepageMetrics;
};

const cards = [
  {
    key: "publishedBooks",
    title: "الكتب المتاحة",
    helper: "كتب منشورة وجاهزة للوصول",
    accent: "from-amber-500/10 to-amber-100",
    icon: BookOpenText,
  },
  {
    key: "publishedArticles",
    title: "المقالات المنشورة",
    helper: "محتوى تربوي وعملي محدث",
    accent: "from-slate-200/60 to-slate-50",
    icon: FileText,
  },
  {
    key: "publishedQuizzes",
    title: "الاختبارات المنشورة",
    helper: "اختبارات جاهزة للمراجعة والقياس",
    accent: "from-sky-500/10 to-sky-100",
    icon: BrainCircuit,
  },
  {
    key: "interactiveQuestions",
    title: "الأسئلة التفاعلية",
    helper: "حجم المحتوى القابل للتطبيق داخل الاختبارات",
    accent: "from-emerald-500/10 to-emerald-100",
    icon: GraduationCap,
  },
  {
    key: "bookDownloads",
    title: "إجمالي التحميلات",
    helper: "مدى الاستفادة من محتوى الكتب",
    accent: "from-orange-500/10 to-orange-100",
    icon: Download,
  },
  {
    key: "quizAttempts",
    title: "محاولات الاختبارات",
    helper: "تفاعل الطلاب مع أدوات التقييم",
    accent: "from-cyan-500/10 to-cyan-100",
    icon: Users,
  },
] as const;

export default function Stats({ metrics }: StatsProps) {
  const [stats, setStats] = useState<VisitorStats | null>(null);

  useEffect(() => {
    const updateVisitorCount = async () => {
      await incrementVisitorCount();
      const visitorStats = await getVisitorStats();
      setStats(visitorStats);
    };

    updateVisitorCount();
  }, []);

  const monthVisits = stats?.thisMonth?.totalVisits ?? 0;
  const totalVisits = stats?.allTime?.totalVisits ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 md:grid-cols-1">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.key}
              className={`relative overflow-hidden rounded-2xl border border-zinc-200 bg-gradient-to-br ${card.accent} p-5 shadow-sm`}
            >
              <div className="absolute -left-6 -top-8 h-24 w-24 rounded-full bg-white/50 blur-2xl" />

              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-zinc-800">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-zinc-600">
                    {card.helper}
                  </p>
                </div>
                <span className="rounded-lg bg-white/80 p-2 text-zinc-700">
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <p className="relative mt-7 text-4xl font-black text-zinc-950">
                {metrics[card.key]}
              </p>
            </article>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-3 md:grid-cols-1">
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-bold text-zinc-500">
            إجمالي الموارد المنشورة
          </p>
          <p className="mt-2 text-3xl font-black text-zinc-950">
            {metrics.totalResources}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-bold text-zinc-500">زوار هذا الشهر</p>
          <p className="mt-2 text-3xl font-black text-zinc-950">
            {monthVisits}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-bold text-zinc-500">إجمالي الزوار</p>
          <p className="mt-2 text-3xl font-black text-zinc-950">
            {totalVisits}
          </p>
        </div>
      </div>
    </div>
  );
}
