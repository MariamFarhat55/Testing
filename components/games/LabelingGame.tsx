"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, Target } from "lucide-react";
import { GameProgress, LivesIndicator, ScoreBadge, CompletionModal, GameHeaderBar } from "./shared";

type LabelItem = {
  id: string;
  name: string;
  description: string;
};

export default function LabelingGame({ data }: { data: any }) {
  const items: LabelItem[] = data?.items || [];
  const labels: string[] = data?.labels || items.map((i: LabelItem) => i.name);
  const title: string = data?.title || "قم بتوصيل كل عنصر بالتسمية الصحيحة";

  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [shuffledLabels] = useState(() => [...labels].sort(() => Math.random() - 0.5));

  const currentItem = items[currentIndex];

  const handleSelect = (label: string) => {
    if (isAnswered) return;
    setSelectedLabel(label);
    setIsAnswered(true);

    if (label === currentItem.name) {
      setScore((s) => s + 1);
    } else {
      setLives((l) => l - 1);
    }
  };

  const nextItem = () => {
    if (lives <= 0 || currentIndex + 1 >= items.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setSelectedLabel(null);
    setIsAnswered(false);
  };

  const restart = () => {
    setCurrentIndex(0);
    setScore(0);
    setLives(3);
    setSelectedLabel(null);
    setIsAnswered(false);
    setIsFinished(false);
  };

  if (isFinished || lives <= 0) {
    return <CompletionModal score={score} total={items.length} onRestart={restart} />;
  }

  if (!currentItem) return <div>لا توجد عناصر.</div>;

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={currentIndex} total={items.length} />
        <div className="flex items-center gap-3">
          <ScoreBadge score={score} />
          <LivesIndicator lives={lives} />
        </div>
      </GameHeaderBar>

      <p className="text-center text-sm font-bold text-zinc-500 mb-4">{title}</p>

      {/* Current item to label */}
      <div className="mb-8 rounded-2xl border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-white p-8 text-center shadow-sm">
        <Target className="h-8 w-8 text-teal-500 mx-auto mb-3" />
        <h3 className="text-2xl font-black text-zinc-800 mb-2">{currentItem.description}</h3>
        <p className="text-sm text-zinc-500">ما هو الاسم الصحيح لهذا العنصر؟</p>
      </div>

      {/* Label options */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
        {shuffledLabels.map((label, i) => {
          const isCorrect = label === currentItem.name;
          const isSelected = label === selectedLabel;

          let cls = "border-zinc-200 bg-white text-zinc-700 hover:border-teal-200 hover:bg-teal-50/30";
          if (isAnswered) {
            if (isCorrect) cls = "border-emerald-500 bg-emerald-50 text-emerald-800";
            else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-800";
            else cls = "border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50";
          }

          return (
            <button
              key={i}
              onClick={() => handleSelect(label)}
              disabled={isAnswered}
              className={`rounded-xl border-2 p-4 text-center text-lg font-bold transition-all flex items-center justify-center gap-2 ${cls}`}
            >
              {label}
              {isAnswered && isCorrect && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              {isAnswered && isSelected && !isCorrect && <XCircle className="h-5 w-5 text-rose-600" />}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={nextItem}
            className="rounded-xl bg-teal-600 px-8 py-3 text-lg font-bold text-white shadow-sm transition-all hover:bg-teal-700 hover:scale-105 active:scale-95"
          >
            {currentIndex + 1 < items.length ? "العنصر التالي" : "عرض النتيجة"}
          </button>
        </div>
      )}
    </div>
  );
}
