"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { GameProgress, ScoreBadge, CompletionModal, GameHeaderBar } from "./shared";

export default function FlashcardsGame({ data }: { data: any }) {
  const cards = data?.cards || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [knownCards, setKnownCards] = useState(0);

  const currentCard = cards[currentIndex];

  const handleNext = (known: boolean) => {
    if (known) setKnownCards((k) => k + 1);
    if (currentIndex + 1 < cards.length) {
      setIsFlipped(false);
      setTimeout(() => setCurrentIndex((i) => i + 1), 150);
    } else {
      setShowResult(true);
    }
  };

  const restart = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowResult(false);
    setKnownCards(0);
  };

  if (showResult) {
    return <CompletionModal score={knownCards} total={cards.length} onRestart={restart} title="اكتملت المراجعة!" />;
  }

  if (!currentCard) return <div>لا توجد بطاقات.</div>;

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={currentIndex} total={cards.length} />
        <ScoreBadge score={knownCards} label="أعرفها" />
      </GameHeaderBar>

      {/* Card */}
      <div
        className="relative w-full h-[280px] perspective-1000 cursor-pointer group mb-8"
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${isFlipped ? "rotate-y-180" : ""}`}>
          {/* Front */}
          <div className="absolute inset-0 w-full h-full backface-hidden rounded-3xl border-2 border-zinc-200 bg-white p-8 flex flex-col items-center justify-center shadow-md">
            <span className="absolute top-4 end-4 text-xs font-bold text-zinc-400 bg-zinc-100 px-2 py-1 rounded-md">الوجه</span>
            <h3 className="text-2xl font-bold text-zinc-800 text-center leading-relaxed" dir="auto">
              {currentCard.front}
            </h3>
            <div className="absolute bottom-5 flex items-center gap-2 text-zinc-400 text-sm">
              <RotateCcw className="w-4 h-4" /> اضغط للقلب
            </div>
          </div>
          {/* Back */}
          <div className="absolute inset-0 w-full h-full backface-hidden rounded-3xl border-2 border-blue-200 bg-blue-50 p-8 flex flex-col items-center justify-center shadow-md rotate-y-180">
            <span className="absolute top-4 end-4 text-xs font-bold text-blue-400 bg-blue-100 px-2 py-1 rounded-md">الظهر</span>
            <h3 className="text-2xl font-bold text-blue-800 text-center leading-relaxed" dir="auto">
              {currentCard.back}
            </h3>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex justify-center gap-4">
        <button
          onClick={() => handleNext(false)}
          className="flex-1 max-w-[200px] py-4 rounded-2xl border-2 border-rose-200 bg-rose-50 text-rose-700 font-bold transition-all hover:bg-rose-100 hover:border-rose-300 active:scale-95"
        >
          أحتاج للتدريب
        </button>
        <button
          onClick={() => handleNext(true)}
          className="flex-1 max-w-[200px] py-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700 font-bold transition-all hover:bg-emerald-100 hover:border-emerald-300 active:scale-95"
        >
          أعرفها ✓
        </button>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}} />
    </div>
  );
}
