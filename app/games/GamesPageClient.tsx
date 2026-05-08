"use client";

import { useEffect, useState, useMemo } from "react";
import { Gamepad2, Search, Sparkles, Filter, SlidersHorizontal } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { EducationalGame } from "@/types/game";
import GameCard from "@/components/big/GameCard";

const GAME_TYPE_FILTERS = [
  { value: "all", label: "الكل", icon: "🎮" },
  { value: "labeling", label: "تسمية", icon: "🏷️" },
  { value: "matching", label: "مطابقة", icon: "🔗" },
  { value: "sorting", label: "تصنيف", icon: "📊" },
  { value: "scenario", label: "سيناريو", icon: "🎭" },
  { value: "word-order", label: "ترتيب", icon: "📝" },
  { value: "memory-flip", label: "ذاكرة", icon: "🧠" },
  { value: "rapid-fire", label: "تحدي سريع", icon: "⚡" },
  { value: "maze-quiz", label: "متاهة", icon: "🗺️" },
  { value: "flash-cards", label: "بطاقات", icon: "📇" },
];

const DIFFICULTY_FILTERS = [
  { value: "all", label: "الكل" },
  { value: "easy", label: "سهل" },
  { value: "medium", label: "متوسط" },
  { value: "hard", label: "صعب" },
];

export default function GamesPageClient({
  initialGames,
}: {
  initialGames: EducationalGame[];
}) {
  const [games] = useState<EducationalGame[]>(initialGames);
  const [search, setSearch] = useState("");
  const [activeType, setActiveType] = useState("all");
  const [activeDifficulty, setActiveDifficulty] = useState("all");

  const filtered = useMemo(() => {
    let result = games;

    if (activeType !== "all") {
      result = result.filter((g) => g.gameType === activeType);
    }

    if (activeDifficulty !== "all") {
      result = result.filter((g) => g.difficulty === activeDifficulty);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.lessonTitle.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return result;
  }, [games, activeType, activeDifficulty, search]);

  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <main className="w-full !p-0">
      <section className="w-full px-6 pb-16 pt-8 md:px-3 md:pb-10 md:pt-4">
        <div className="mx-auto w-full max-w-6xl space-y-8">
          {/* ═══════════════ Hero Header ═══════════════ */}
          <div
            className={`relative overflow-hidden rounded-3xl border border-zinc-200/70 bg-gradient-to-br from-blue-50 via-white to-emerald-50 p-10 text-center shadow-sm transition-all duration-700 md:rounded-2xl md:p-6 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            <div className="pointer-events-none absolute -start-20 -top-20 h-60 w-60 rounded-full bg-blue-200/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -end-16 h-48 w-48 rounded-full bg-emerald-200/20 blur-3xl" />

            <div className="relative z-10">
              <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-2xl border border-blue-200/60 bg-white/90 px-4 py-2.5 text-blue-700 shadow-sm backdrop-blur-sm">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-bold">تعلّم بمتعة!</span>
              </div>

              <h1 className="text-4xl font-black tracking-tight text-zinc-900 md:text-2xl">
                الألعاب التعليمية
              </h1>

              <p className="mx-auto mt-4 max-w-xl text-base leading-8 text-zinc-600 md:text-sm md:leading-7">
                أنشطة تفاعلية مصممة بعناية تضيف جانباً ممتعاً للتعلم وتساعد على
                تثبيت المفاهيم بأسلوب مبتكر وشيِّق.
              </p>

              <div className="mx-auto mt-6 flex max-w-sm items-center justify-center gap-6 text-center md:gap-4">
                <div>
                  <p className="text-2xl font-black text-blue-700 md:text-xl">
                    {games.length}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-zinc-500">
                    لعبة متاحة
                  </p>
                </div>
                <div className="h-8 w-px bg-zinc-200" />
                <div>
                  <p className="text-2xl font-black text-emerald-600 md:text-xl">
                    {new Set(games.map((g) => g.gameType)).size}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-zinc-500">
                    نوع تفاعلي
                  </p>
                </div>
                <div className="h-8 w-px bg-zinc-200" />
                <div>
                  <p className="text-2xl font-black text-amber-600 md:text-xl">3</p>
                  <p className="mt-0.5 text-xs font-semibold text-zinc-500">
                    مستويات صعوبة
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ═══════════════ Toolbar ═══════════════ */}
          <div
            className={`space-y-4 transition-all duration-700 delay-100 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            {/* Search bar */}
            <div className="relative">
              <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
              <input
                id="games-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم اللعبة أو الموضوع..."
                className="h-12 w-full rounded-2xl border border-zinc-200 bg-white pe-4 ps-12 text-sm font-semibold text-zinc-900 shadow-sm outline-none transition-all placeholder:text-zinc-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Game type tabs */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 shrink-0 text-zinc-400" />
              <Tabs
                value={activeType}
                onValueChange={(val) => setActiveType(val)}
                className="w-full"
              >
                <TabsList className="flex h-auto flex-wrap gap-1.5 bg-transparent p-0">
                  {GAME_TYPE_FILTERS.map((filter) => (
                    <TabsTrigger
                      key={filter.value}
                      value={filter.value}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-zinc-600 transition-all data-[state=active]:border-blue-200 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:shadow-sm hover:bg-zinc-50"
                    >
                      <span className="text-sm">{filter.icon}</span>
                      {filter.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            {/* Difficulty filter */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-zinc-400" />
              <div className="flex flex-wrap gap-1.5">
                {DIFFICULTY_FILTERS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setActiveDifficulty(d.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                      activeDifficulty === d.value
                        ? "bg-zinc-900 text-white shadow-sm"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ═══════════════ Games Grid ═══════════════ */}
          {filtered.length === 0 ? (
            <div
              className={`rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/50 py-20 text-center transition-all duration-700 delay-200 ${
                visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              }`}
            >
              <div className="mx-auto mb-4 inline-flex rounded-2xl border border-zinc-200/60 bg-white p-4">
                <Gamepad2 className="h-8 w-8 text-zinc-300" />
              </div>
              <p className="text-base font-bold text-zinc-500">
                {search || activeType !== "all" || activeDifficulty !== "all"
                  ? "لا توجد نتائج مطابقة لبحثك."
                  : "لا توجد ألعاب متاحة حالياً."}
              </p>
              <p className="mt-1.5 text-sm text-zinc-400">
                {search || activeType !== "all" || activeDifficulty !== "all"
                  ? "جرّب تغيير كلمة البحث أو الفلتر."
                  : "تابع المنصة للاطلاع على الإضافات القادمة."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-5 lg:grid-cols-2 md:grid-cols-2 sm:!grid-cols-1">
              {filtered.map((game, i) => (
                <div
                  key={game.id}
                  className={`transition-all duration-500 ${
                    visible
                      ? "translate-y-0 opacity-100"
                      : "translate-y-6 opacity-0"
                  }`}
                  style={{ transitionDelay: `${200 + i * 60}ms` }}
                >
                  <GameCard game={game} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
