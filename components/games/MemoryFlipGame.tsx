"use client";

import { useState, useEffect, useCallback } from "react";
import { RefreshCw } from "lucide-react";
import { GameProgress, ScoreBadge, CompletionModal, GameHeaderBar } from "./shared";

type FlipCard = {
  id: number;
  pairId: number;
  text: string;
  isFlipped: boolean;
  isMatched: boolean;
};

export default function MemoryFlipGame({ data }: { data: any }) {
  const pairs: { front: string; back: string }[] = data?.pairs || [];

  const buildCards = useCallback((): FlipCard[] => {
    const cards: FlipCard[] = [];
    pairs.forEach((pair, i) => {
      cards.push({ id: i * 2, pairId: i, text: pair.front, isFlipped: false, isMatched: false });
      cards.push({ id: i * 2 + 1, pairId: i, text: pair.back, isFlipped: false, isMatched: false });
    });
    return cards.sort(() => Math.random() - 0.5);
  }, [pairs]);

  const [cards, setCards] = useState<FlipCard[]>(buildCards);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const totalPairs = pairs.length;

  const handleFlip = (index: number) => {
    if (isLocked) return;
    if (cards[index].isFlipped || cards[index].isMatched) return;
    if (flipped.length >= 2) return;

    const newCards = [...cards];
    newCards[index].isFlipped = true;
    setCards(newCards);

    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      setIsLocked(true);

      const [first, second] = newFlipped;
      if (cards[first].pairId === newCards[second].pairId) {
        // Match!
        setTimeout(() => {
          setCards((prev) => {
            const updated = [...prev];
            updated[first].isMatched = true;
            updated[second].isMatched = true;
            return updated;
          });
          setMatchedCount((c) => {
            const newCount = c + 1;
            if (newCount >= totalPairs) {
              setTimeout(() => setIsFinished(true), 500);
            }
            return newCount;
          });
          setFlipped([]);
          setIsLocked(false);
        }, 600);
      } else {
        // No match
        setTimeout(() => {
          setCards((prev) => {
            const updated = [...prev];
            updated[first].isFlipped = false;
            updated[second].isFlipped = false;
            return updated;
          });
          setFlipped([]);
          setIsLocked(false);
        }, 900);
      }
    }
  };

  const restart = () => {
    setCards(buildCards());
    setFlipped([]);
    setMoves(0);
    setMatchedCount(0);
    setIsLocked(false);
    setIsFinished(false);
  };

  // Score based on efficiency
  const maxMoves = totalPairs * 3;
  const efficiencyScore = Math.max(0, maxMoves - moves);

  if (isFinished) {
    return <CompletionModal score={matchedCount} total={totalPairs} onRestart={restart} title="تم العثور على جميع الأزواج!" />;
  }

  const gridCols = cards.length <= 8 ? "grid-cols-4" : cards.length <= 12 ? "grid-cols-4" : "grid-cols-5";

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={matchedCount} total={totalPairs} />
        <div className="flex items-center gap-3">
          <ScoreBadge score={matchedCount} label="أزواج" />
          <span className="text-xs font-bold text-zinc-500">المحاولات: {moves}</span>
        </div>
      </GameHeaderBar>

      <div className={`grid ${gridCols} gap-3 sm:grid-cols-3`}>
        {cards.map((card, i) => {
          const isRevealed = card.isFlipped || card.isMatched;
          return (
            <button
              key={card.id}
              onClick={() => handleFlip(i)}
              disabled={isRevealed || isLocked}
              className={`relative aspect-square rounded-xl border-2 text-sm font-bold transition-all duration-300 ${
                card.isMatched
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700 scale-95 opacity-70"
                  : card.isFlipped
                  ? "border-blue-400 bg-blue-50 text-blue-800 scale-105 shadow-lg"
                  : "border-zinc-200 bg-white text-transparent hover:border-zinc-300 hover:shadow-sm cursor-pointer"
              }`}
            >
              {isRevealed ? (
                <span className="absolute inset-0 flex items-center justify-center p-2 text-center leading-tight">
                  {card.text}
                </span>
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-2xl">❓</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
