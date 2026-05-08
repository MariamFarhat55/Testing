"use client";

import Link from "next/link";
import { Gamepad2, Clock } from "lucide-react";
import type { EducationalGame } from "@/types/game";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS } from "@/types/game";

type GameCardProps = {
  game: EducationalGame;
};

const SUBJECT_COLORS: Record<string, { bg: string; text: string; icon: string }> = {
  "اللغة العربية": { bg: "bg-violet-50", text: "text-violet-700", icon: "📖" },
  "الرياضيات": { bg: "bg-blue-50", text: "text-blue-700", icon: "🧮" },
  "التربية الإسلامية": { bg: "bg-emerald-50", text: "text-emerald-700", icon: "🕌" },
  "العلوم": { bg: "bg-teal-50", text: "text-teal-700", icon: "🔬" },
  "الدراسات الاجتماعية": { bg: "bg-amber-50", text: "text-amber-700", icon: "🌍" },
  "اللغة الإنجليزية": { bg: "bg-rose-50", text: "text-rose-700", icon: "ABC" },
};

const GAME_TYPE_ICONS: Record<string, string> = {
  labeling: "🏷️",
  matching: "🔗",
  sorting: "📊",
  scenario: "🎭",
  "word-order": "📝",
  "memory-flip": "🧠",
  "rapid-fire": "⚡",
  "maze-quiz": "🗺️",
  "flash-cards": "📇",
  quiz: "❓",
  "true-false": "✅",
};

export default function GameCard({ game }: GameCardProps) {
  const diff = DIFFICULTY_COLORS[game.difficulty];
  const cat = SUBJECT_COLORS[game.subject] || { bg: "bg-slate-50", text: "text-slate-700", icon: "🎯" };
  const typeIcon = GAME_TYPE_ICONS[game.gameType] || "🎮";

  return (
    <article
      id={`game-card-${game.id}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg hover:shadow-blue-100/40"
    >
      {/* ── Thumbnail ── */}
      <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-sky-50 via-white to-emerald-50">
        <div className="flex h-full w-full items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <span className="text-5xl transition-transform duration-300 group-hover:scale-110">
              {typeIcon}
            </span>
            <span className="text-xs font-bold text-zinc-400">
              {game.gameType === "rapid-fire" ? "تحدي سريع" :
               game.gameType === "maze-quiz" ? "متاهة" :
               game.gameType === "memory-flip" ? "ذاكرة" :
               game.gameType === "sorting" ? "تصنيف" :
               game.gameType === "scenario" ? "سيناريو" :
               game.gameType === "labeling" ? "تسمية" :
               game.gameType === "matching" ? "مطابقة" :
               game.gameType === "word-order" ? "ترتيب" :
               game.gameType === "flash-cards" ? "بطاقات" : "لعبة"}
            </span>
          </div>
        </div>

        {/* Difficulty badge (top-left) */}
        <span
          className={`absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm ${diff.bg} ${diff.text} ${diff.border}`}
        >
          <span className={`inline-block h-1.5 w-1.5 rounded-full ${diff.dot}`} />
          {DIFFICULTY_LABELS[game.difficulty]}
        </span>

        {/* Subject badge (top-right) */}
        <span
          className={`absolute end-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm ${cat.bg} ${cat.text}`}
        >
          <span>{cat.icon}</span>
          {game.subject}
        </span>

        {/* Hover overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/5 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>

      {/* ── Content ── */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="line-clamp-1 text-base font-extrabold text-zinc-900 transition-colors group-hover:text-blue-700">
          {game.title}
        </h2>

        <p className="line-clamp-2 text-sm leading-6 text-zinc-500">
          {game.description}
        </p>

        <div className="mt-1 flex flex-wrap gap-1.5">
          <span className="inline-flex rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
            {game.grade}
          </span>
          {game.estimatedTime && (
            <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
              <Clock className="h-2.5 w-2.5" />
              {game.estimatedTime}
            </span>
          )}
        </div>

        {/* CTA */}
        <div className="mt-auto pt-3">
          <Link
            href={`/games/${game.id}`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-700 to-blue-600 py-2.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:shadow-md hover:shadow-blue-200/50 active:scale-[0.98]"
          >
            <Gamepad2 className="h-4 w-4" />
            العب الآن
          </Link>
        </div>
      </div>
    </article>
  );
}
