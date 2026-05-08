import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Gamepad2,
  ExternalLink,
  Shield,
  MonitorPlay,
} from "lucide-react";

import { gamesSeedData } from "@/lib/games-data";
import { isAllowedGameEmbedUrl } from "@/lib/games-utils";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS } from "@/types/game";

import GameIframeContainer from "@/app/games/[id]/GameIframeContainer";
import NativeGameEngine from "@/components/games/NativeGameEngine";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

// Simplified mapping for Subject Colors
const SUBJECT_COLORS: Record<string, { bg: string; text: string; icon: string }> = {
  "اللغة العربية": { bg: "bg-violet-50", text: "text-violet-700", icon: "📖" },
  "الرياضيات": { bg: "bg-blue-50", text: "text-blue-700", icon: "🧮" },
  "التربية الإسلامية": { bg: "bg-emerald-50", text: "text-emerald-700", icon: "🕌" },
  "العلوم": { bg: "bg-teal-50", text: "text-teal-700", icon: "🔬" },
  "الدراسات الاجتماعية": { bg: "bg-amber-50", text: "text-amber-700", icon: "🌍" },
  "اللغة الإنجليزية": { bg: "bg-rose-50", text: "text-rose-700", icon: "ABC" },
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const game = gamesSeedData.find((g) => g.id === id);

  return {
    title: game ? `${game.title} | الألعاب التعليمية` : "لعبة غير موجودة",
    description: game
      ? game.description
      : "هذه اللعبة غير متاحة حالياً.",
  };
}

export default async function GamePlayPage({ params }: PageProps) {
  const { id } = await params;

  const game = gamesSeedData.find((g) => g.id === id);

  if (!game) notFound();

  const diff = DIFFICULTY_COLORS[game.difficulty];
  const cat = SUBJECT_COLORS[game.subject] || { bg: "bg-slate-50", text: "text-slate-700", icon: "🎯" };
  const isNative = game.provider === "native";
  const isAllowed = isNative || isAllowedGameEmbedUrl(game.embedUrl);

  return (
    <main className="w-full !p-0">
      <section className="w-full px-6 pb-12 pt-6 md:px-3 md:pb-8 md:pt-3">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          {/* ── Breadcrumb & Back ── */}
          <div className="flex items-center gap-3">
            <Link
              href="/games"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-zinc-700 shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <ArrowRight className="h-4 w-4" />
              العودة للألعاب
            </Link>
          </div>

          {/* ── Game Info Header ── */}
          <header className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-gradient-to-br from-blue-50/50 via-white to-emerald-50/50 p-6 shadow-sm md:p-4">
            <div className="flex items-start justify-between gap-4 md:flex-col">
              <div className="space-y-3">
                {/* Title */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex rounded-xl border border-blue-200/60 bg-blue-50 p-2.5">
                    <Gamepad2 className="h-6 w-6 text-blue-600" />
                  </div>
                  <h1 className="text-2xl font-black text-zinc-900 md:text-xl">
                    {game.title}
                  </h1>
                </div>

                {/* Description */}
                <p className="max-w-xl text-sm leading-7 text-zinc-600">
                  {game.description}
                </p>

                {/* Info Badges */}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="inline-flex items-center rounded-md bg-white border px-2 py-1 text-xs font-semibold text-zinc-600">
                    الدرس: {game.lessonTitle}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-white border px-2 py-1 text-xs font-semibold text-zinc-600">
                    {game.grade} - {game.term}
                  </span>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${diff.bg} ${diff.text} ${diff.border}`}
                  >
                    <span className={`inline-block h-1.5 w-1.5 rounded-full ${diff.dot}`} />
                    {DIFFICULTY_LABELS[game.difficulty]}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${cat.bg} ${cat.text}`}
                  >
                    <span>{cat.icon}</span>
                    {game.subject}
                  </span>
                </div>
              </div>

              {/* External link button (only if not native) */}
              {!isNative && game.embedUrl && (
                <a
                  href={game.embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-bold text-zinc-700 shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 md:w-full md:justify-center"
                >
                  <ExternalLink className="h-4 w-4" />
                  فتح في نافذة جديدة
                </a>
              )}
            </div>
          </header>

          {/* ── Game Area ── */}
          <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm min-h-[500px] flex flex-col">
            {/* Toolbar */}
            <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/80 px-4 py-3 shrink-0">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-600">
                <MonitorPlay className="h-4 w-4 text-blue-500" />
                منطقة اللعب
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  <Shield className="h-3 w-3" />
                  بيئة آمنة
                </span>
              </div>
            </div>

            {/* Game Render Content */}
            <div className="flex-1 flex flex-col relative bg-white">
              {isNative ? (
                <NativeGameEngine game={game} />
              ) : isAllowed ? (
                <GameIframeContainer
                  src={game.embedUrl}
                  title={game.title}
                />
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center bg-zinc-50 h-full">
                  <Shield className="h-12 w-12 text-zinc-300 mb-3" />
                  <h3 className="text-lg font-bold text-zinc-700">الرابط غير مدعوم للتضمين</h3>
                  <p className="text-sm text-zinc-500 mt-2 max-w-md">
                    عذراً، هذا الرابط غير مسموح بعرضه داخل المنصة لأسباب أمنية.
                    يمكنك فتح اللعبة في نافذة جديدة.
                  </p>
                  <a
                    href={game.embedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
                  >
                    <ExternalLink className="h-4 w-4" />
                    فتح اللعبة الآن
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* ── Tips ── */}
          <div className="rounded-2xl border border-amber-200/60 bg-amber-50/50 p-5 md:p-4">
            <p className="text-sm font-bold text-amber-800">💡 نصائح:</p>
            <ul className="mt-2 space-y-1.5 text-sm leading-7 text-amber-700">
              <li>• استخدم زر الشاشة الكاملة للحصول على تجربة أفضل.</li>
              <li>• إذا واجهتك مشكلة، جرب إعادة تشغيل اللعبة عبر تحديث الصفحة.</li>
              <li>• بعض الألعاب قد تحتاج وقتاً للتحميل.</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
