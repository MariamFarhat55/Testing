"use client";

import { Heart, Star, Trophy, RefreshCw, ArrowRight, Clock, Zap } from "lucide-react";

/* ───────── Progress Bar ───────── */
export function GameProgress({ current, total }: { current: number; total: number }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between text-xs font-bold text-zinc-500">
        <span>{current} / {total}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* ───────── Lives / Hearts ───────── */
export function LivesIndicator({ lives, maxLives = 3 }: { lives: number; maxLives?: number }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: maxLives }).map((_, i) => (
        <Heart
          key={i}
          className={`h-5 w-5 transition-all duration-300 ${
            i < lives ? "fill-rose-500 text-rose-500 scale-100" : "fill-zinc-200 text-zinc-200 scale-90"
          }`}
        />
      ))}
    </div>
  );
}

/* ───────── Score Badge ───────── */
export function ScoreBadge({ score, label = "النقاط" }: { score: number; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">
      <Zap className="h-3.5 w-3.5" />
      {label}: {score}
    </span>
  );
}

/* ───────── Streak Badge ───────── */
export function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 animate-bounce">
      🔥 سلسلة: {streak}
    </span>
  );
}

/* ───────── Timer ───────── */
export function Timer({ seconds }: { seconds: number }) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const isLow = seconds <= 10;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${
      isLow ? "bg-rose-50 text-rose-700 animate-pulse" : "bg-zinc-100 text-zinc-700"
    }`}>
      <Clock className="h-3.5 w-3.5" />
      {mins}:{secs.toString().padStart(2, "0")}
    </span>
  );
}

/* ───────── Stars Rating ───────── */
function getStars(score: number, total: number): number {
  const pct = (score / total) * 100;
  if (pct >= 90) return 3;
  if (pct >= 60) return 2;
  if (pct >= 30) return 1;
  return 0;
}

export function StarsRating({ score, total }: { score: number; total: number }) {
  const stars = getStars(score, total);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3].map((s) => (
        <Star
          key={s}
          className={`h-8 w-8 transition-all duration-500 ${
            s <= stars ? "fill-amber-400 text-amber-400 scale-110" : "fill-zinc-200 text-zinc-200"
          }`}
          style={{ transitionDelay: `${s * 150}ms` }}
        />
      ))}
    </div>
  );
}

/* ───────── Completion Modal ───────── */
export function CompletionModal({
  score,
  total,
  onRestart,
  onBack,
  title = "اكتملت اللعبة!",
}: {
  score: number;
  total: number;
  onRestart: () => void;
  onBack?: () => void;
  title?: string;
}) {
  const pct = Math.round((score / total) * 100);
  const message =
    pct >= 90 ? "أداء رائع! 🎉" :
    pct >= 60 ? "عمل جيد! استمر 💪" :
    pct >= 30 ? "محاولة جيدة. حاول مرة أخرى! 🔄" :
    "لا تيأس! حاول مرة أخرى 💡";

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <Trophy className="h-16 w-16 text-amber-400 mb-4" />
      <h2 className="text-3xl font-black text-zinc-800 mb-2">{title}</h2>
      
      <StarsRating score={score} total={total} />
      
      <div className="mt-6 text-5xl font-black text-blue-600">
        {score} / {total}
      </div>
      <p className="mt-2 text-lg text-zinc-500">{pct}% صحيح</p>
      <p className="mt-3 text-base font-bold text-zinc-600">{message}</p>

      <div className="mt-8 flex items-center gap-3">
        <button
          onClick={onRestart}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:scale-105 active:scale-95"
        >
          <RefreshCw className="h-4 w-4" /> العب مرة أخرى
        </button>
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-6 py-3 text-sm font-bold text-zinc-700 shadow-sm transition-all hover:bg-zinc-50"
          >
            <ArrowRight className="h-4 w-4" /> العودة
          </button>
        )}
      </div>

      <p className="mt-6 text-[10px] text-zinc-400">
        للاستفسارات الصحية الحقيقية، تواصل مع متخصص في الرعاية الصحية.
      </p>
    </div>
  );
}

/* ───────── Feedback Flash ───────── */
export function FeedbackFlash({ isCorrect }: { isCorrect: boolean }) {
  return (
    <div className={`pointer-events-none fixed inset-0 z-50 transition-opacity duration-300 ${
      isCorrect ? "bg-emerald-500/10" : "bg-rose-500/10"
    }`} />
  );
}

/* ───────── Game Header Bar ───────── */
export function GameHeaderBar({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 border border-zinc-100 px-4 py-3 mb-6">
      {children}
    </div>
  );
}
