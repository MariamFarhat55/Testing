"use client";

import { useState, useCallback } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { GameProgress, LivesIndicator, ScoreBadge, StreakBadge, CompletionModal, GameHeaderBar } from "./shared";

type SortItem = { text: string; category: string };

export default function SortingGame({ data }: { data: any }) {
  const categories: string[] = data?.categories || [];
  const allItems: SortItem[] = data?.items || [];

  const [remaining, setRemaining] = useState<SortItem[]>(() =>
    [...allItems].sort(() => Math.random() - 0.5)
  );
  const [sorted, setSorted] = useState<Record<string, SortItem[]>>(() =>
    Object.fromEntries(categories.map((c) => [c, []]))
  );
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; correct: boolean } | null>(null);
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  const currentItem = remaining[0] ?? null;

  const handleDrop = useCallback(
    (category: string) => {
      if (!currentItem || isFinished) return;

      const isCorrect = currentItem.category === category;

      if (isCorrect) {
        setScore((s) => s + 1 + Math.floor(streak / 2));
        setStreak((s) => s + 1);
        setSorted((prev) => ({
          ...prev,
          [category]: [...prev[category], currentItem],
        }));
        setFeedback({ text: "صحيح! ✓", correct: true });
      } else {
        setLives((l) => l - 1);
        setStreak(0);
        setFeedback({ text: `خطأ! المكان الصحيح: ${currentItem.category}`, correct: false });
      }

      setRemaining((prev) => prev.slice(1));
      setSelectedItem(null);

      setTimeout(() => setFeedback(null), 1200);

      if (remaining.length <= 1 || lives <= 1) {
        setTimeout(() => setIsFinished(true), 600);
      }
    },
    [currentItem, isFinished, remaining.length, lives, streak]
  );

  const restart = () => {
    setRemaining([...allItems].sort(() => Math.random() - 0.5));
    setSorted(Object.fromEntries(categories.map((c) => [c, []])));
    setScore(0);
    setLives(3);
    setStreak(0);
    setFeedback(null);
    setSelectedItem(null);
    setIsFinished(false);
  };

  if (isFinished || lives <= 0) {
    return <CompletionModal score={score} total={allItems.length} onRestart={restart} />;
  }

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={allItems.length - remaining.length} total={allItems.length} />
        <div className="flex items-center gap-3">
          <StreakBadge streak={streak} />
          <ScoreBadge score={score} />
          <LivesIndicator lives={lives} />
        </div>
      </GameHeaderBar>

      {/* Current Item */}
      {currentItem && (
        <div className="mb-8 text-center">
          <p className="text-sm font-bold text-zinc-400 mb-2">صنّف هذا العنصر:</p>
          <div className="inline-block rounded-2xl border-2 border-blue-200 bg-blue-50 px-8 py-5 text-xl font-black text-blue-800 shadow-sm transition-all hover:shadow-md">
            {currentItem.text}
          </div>
        </div>
      )}

      {/* Feedback */}
      {feedback && (
        <div className={`mb-4 text-center py-2 rounded-xl font-bold text-sm transition-all ${
          feedback.correct ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
        }`}>
          {feedback.correct ? <CheckCircle2 className="inline h-4 w-4 me-1" /> : <XCircle className="inline h-4 w-4 me-1" />}
          {feedback.text}
        </div>
      )}

      {/* Category Bins */}
      <div className={`grid gap-4 ${categories.length === 2 ? "grid-cols-2" : "grid-cols-3"} sm:grid-cols-1`}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => handleDrop(cat)}
            disabled={!currentItem}
            className="flex flex-col items-center rounded-2xl border-2 border-dashed border-zinc-200 bg-zinc-50/50 p-5 min-h-[160px] transition-all hover:border-blue-300 hover:bg-blue-50/30 active:scale-[0.98] disabled:opacity-50"
          >
            <span className="text-lg font-black text-zinc-700 mb-3">{cat}</span>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {sorted[cat]?.map((item, i) => (
                <span key={i} className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  {item.text}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
