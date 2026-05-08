"use client";

import { useState, useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { GameProgress, LivesIndicator, ScoreBadge, StreakBadge, CompletionModal, GameHeaderBar } from "./shared";

export default function MatchingGame({ data }: { data: any }) {
  const pairs = data?.pairs || [];

  const [terms, setTerms] = useState<{ id: string; text: string; matched: boolean }[]>([]);
  const [definitions, setDefinitions] = useState<{ id: string; text: string; matched: boolean }[]>([]);
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const [selectedDefinition, setSelectedDefinition] = useState<string | null>(null);
  const [errorPair, setErrorPair] = useState<{ term: string; definition: string } | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [streak, setStreak] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    initializeGame();
  }, []);

  const initializeGame = () => {
    const t = pairs.map((p: any, i: number) => ({ id: `t_${i}`, text: p.term, matched: false }));
    const d = pairs.map((p: any, i: number) => ({ id: `d_${i}`, text: p.definition, matched: false }));
    setTerms([...t].sort(() => Math.random() - 0.5));
    setDefinitions([...d].sort(() => Math.random() - 0.5));
    setSelectedTerm(null);
    setSelectedDefinition(null);
    setErrorPair(null);
    setScore(0);
    setLives(3);
    setStreak(0);
    setMatchedCount(0);
    setIsFinished(false);
  };

  useEffect(() => {
    if (selectedTerm && selectedDefinition) {
      const termIndex = selectedTerm.replace("t_", "");
      const defIndex = selectedDefinition.replace("d_", "");

      if (termIndex === defIndex) {
        const bonus = 1 + Math.floor(streak / 2);
        setScore((s) => s + bonus);
        setStreak((s) => s + 1);
        setTerms((prev) => prev.map((t) => (t.id === selectedTerm ? { ...t, matched: true } : t)));
        setDefinitions((prev) => prev.map((d) => (d.id === selectedDefinition ? { ...d, matched: true } : d)));
        setMatchedCount((c) => {
          const newCount = c + 1;
          if (newCount >= pairs.length) setTimeout(() => setIsFinished(true), 400);
          return newCount;
        });
        setSelectedTerm(null);
        setSelectedDefinition(null);
      } else {
        setErrorPair({ term: selectedTerm, definition: selectedDefinition });
        setLives((l) => l - 1);
        setStreak(0);
        setTimeout(() => {
          setSelectedTerm(null);
          setSelectedDefinition(null);
          setErrorPair(null);
          if (lives <= 1) setIsFinished(true);
        }, 800);
      }
    }
  }, [selectedTerm, selectedDefinition]);

  if (isFinished || lives <= 0) {
    return <CompletionModal score={matchedCount} total={pairs.length} onRestart={initializeGame} />;
  }

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={matchedCount} total={pairs.length} />
        <div className="flex items-center gap-3">
          <StreakBadge streak={streak} />
          <ScoreBadge score={score} />
          <LivesIndicator lives={lives} />
        </div>
      </GameHeaderBar>

      <p className="text-center text-sm font-bold text-zinc-500 mb-6">
        صل كل عنصر بالقائمة اليمنى بما يناسبه في القائمة اليسرى
      </p>

      <div className="grid grid-cols-2 gap-6 md:gap-4">
        <div className="flex flex-col gap-3">
          {terms.map((term) => {
            if (term.matched) {
              return (
                <div key={term.id} className="p-4 rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700 text-center font-bold opacity-60 flex justify-center items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> {term.text}
                </div>
              );
            }
            const isSelected = selectedTerm === term.id;
            const isError = errorPair?.term === term.id;
            return (
              <button
                key={term.id}
                onClick={() => !errorPair && setSelectedTerm(isSelected ? null : term.id)}
                className={`p-4 rounded-xl border-2 text-center font-bold transition-all ${
                  isError ? "border-rose-500 bg-rose-50 text-rose-700" :
                  isSelected ? "border-blue-500 bg-blue-50 text-blue-700 shadow-md scale-[1.02]" :
                  "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                }`}
              >
                {term.text}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3">
          {definitions.map((def) => {
            if (def.matched) {
              return (
                <div key={def.id} className="p-4 rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700 text-center font-bold opacity-60 flex justify-center items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> {def.text}
                </div>
              );
            }
            const isSelected = selectedDefinition === def.id;
            const isError = errorPair?.definition === def.id;
            return (
              <button
                key={def.id}
                onClick={() => !errorPair && setSelectedDefinition(isSelected ? null : def.id)}
                className={`p-4 rounded-xl border-2 text-center font-bold transition-all ${
                  isError ? "border-rose-500 bg-rose-50 text-rose-700" :
                  isSelected ? "border-amber-500 bg-amber-50 text-amber-700 shadow-md scale-[1.02]" :
                  "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                }`}
              >
                {def.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
