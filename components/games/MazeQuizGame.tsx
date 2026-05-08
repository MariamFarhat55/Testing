"use client";

import { useState } from "react";
import { MapPin, CheckCircle2, XCircle } from "lucide-react";
import { GameProgress, LivesIndicator, ScoreBadge, CompletionModal, GameHeaderBar } from "./shared";

type MazeNode = {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
};

export default function MazeQuizGame({ data }: { data: any }) {
  const nodes: MazeNode[] = data?.nodes || [];
  const [currentNode, setCurrentNode] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [path, setPath] = useState<boolean[]>([]);

  const node = nodes[currentNode];

  const handleAnswer = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);

    const correct = index === node.correctIndex;
    setPath((p) => [...p, correct]);

    if (correct) {
      setScore((s) => s + 1);
    } else {
      setLives((l) => l - 1);
    }
  };

  const advance = () => {
    if (lives <= 0 || currentNode + 1 >= nodes.length) {
      setIsFinished(true);
      return;
    }
    setCurrentNode((n) => n + 1);
    setSelectedOption(null);
    setIsAnswered(false);
  };

  const restart = () => {
    setCurrentNode(0);
    setScore(0);
    setLives(3);
    setSelectedOption(null);
    setIsAnswered(false);
    setIsFinished(false);
    setPath([]);
  };

  if (isFinished || lives <= 0) {
    return <CompletionModal score={score} total={nodes.length} onRestart={restart} title="انتهى المتاهة!" />;
  }

  if (!node) return <div>لا توجد أسئلة.</div>;

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={currentNode} total={nodes.length} />
        <div className="flex items-center gap-3">
          <ScoreBadge score={score} />
          <LivesIndicator lives={lives} />
        </div>
      </GameHeaderBar>

      {/* Path Visualization */}
      <div className="flex items-center justify-center gap-1 mb-6 flex-wrap">
        {nodes.map((_, i) => {
          const isDone = i < path.length;
          const isCurrent = i === currentNode;
          const wasCorrect = path[i];
          return (
            <div key={i} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                isCurrent ? "border-blue-500 bg-blue-50 text-blue-700 scale-110 shadow-md" :
                isDone && wasCorrect ? "border-emerald-400 bg-emerald-50 text-emerald-700" :
                isDone && !wasCorrect ? "border-rose-400 bg-rose-50 text-rose-700" :
                "border-zinc-200 bg-zinc-50 text-zinc-400"
              }`}>
                {isCurrent ? <MapPin className="h-4 w-4" /> : isDone ? (wasCorrect ? "✓" : "✗") : i + 1}
              </div>
              {i < nodes.length - 1 && (
                <div className={`w-6 h-0.5 ${isDone ? (wasCorrect ? "bg-emerald-300" : "bg-rose-300") : "bg-zinc-200"}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Question */}
      <div className="mb-8 rounded-2xl bg-gradient-to-br from-indigo-50 to-white p-6 text-center border border-indigo-100 shadow-sm">
        <p className="text-xs font-bold text-indigo-500 mb-2">محطة {currentNode + 1} من {nodes.length}</p>
        <h3 className="text-xl font-bold text-zinc-800 leading-relaxed">{node.question}</h3>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {node.options.map((opt, i) => {
          const isCorrect = i === node.correctIndex;
          const isSelected = i === selectedOption;
          let cls = "border-zinc-200 bg-white text-zinc-700 hover:border-indigo-200 hover:bg-indigo-50/30";
          if (isAnswered) {
            if (isCorrect) cls = "border-emerald-500 bg-emerald-50 text-emerald-800";
            else if (isSelected) cls = "border-rose-500 bg-rose-50 text-rose-800";
            else cls = "border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50";
          }
          return (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              disabled={isAnswered}
              className={`w-full rounded-xl border-2 p-4 text-start text-lg font-bold transition-all flex items-center justify-between ${cls}`}
            >
              <span>{opt}</span>
              {isAnswered && isCorrect && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              {isAnswered && isSelected && !isCorrect && <XCircle className="h-5 w-5 text-rose-600" />}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={advance}
            className="rounded-xl bg-indigo-600 px-8 py-3 text-lg font-bold text-white shadow-sm transition-all hover:bg-indigo-700 hover:scale-105 active:scale-95"
          >
            {currentNode + 1 < nodes.length ? "المحطة التالية 🗺️" : "عرض النتيجة"}
          </button>
        </div>
      )}
    </div>
  );
}
