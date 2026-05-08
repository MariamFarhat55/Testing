"use client";

import { useState } from "react";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { GameProgress, LivesIndicator, ScoreBadge, CompletionModal, GameHeaderBar } from "./shared";

type ScenarioStep = {
  situation: string;
  options: { text: string; correct: boolean; feedback: string }[];
};

export default function ScenarioGame({ data }: { data: any }) {
  const steps: ScenarioStep[] = data?.steps || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const currentStep = steps[currentIndex];

  const handleSelect = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);
    const option = currentStep.options[index];
    if (option.correct) {
      setScore((s) => s + 1);
    } else {
      setLives((l) => l - 1);
    }
  };

  const nextStep = () => {
    if (lives <= 1 && !currentStep.options[selectedOption!]?.correct) {
      setIsFinished(true);
      return;
    }
    if (currentIndex + 1 < steps.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setIsFinished(true);
    }
  };

  const restart = () => {
    setCurrentIndex(0);
    setScore(0);
    setLives(3);
    setSelectedOption(null);
    setIsAnswered(false);
    setIsFinished(false);
  };

  if (isFinished || lives <= 0) {
    return <CompletionModal score={score} total={steps.length} onRestart={restart} />;
  }

  if (!currentStep) return <div>لا توجد سيناريوهات.</div>;

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={currentIndex} total={steps.length} />
        <div className="flex items-center gap-3">
          <ScoreBadge score={score} />
          <LivesIndicator lives={lives} />
        </div>
      </GameHeaderBar>

      {/* Scenario */}
      <div className="mb-8 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-6 shadow-sm">
        <div className="flex items-start gap-3 mb-4">
          <ShieldCheck className="h-6 w-6 text-blue-500 shrink-0 mt-1" />
          <p className="text-sm font-bold text-blue-600">الموقف {currentIndex + 1} من {steps.length}</p>
        </div>
        <h3 className="text-xl font-bold text-zinc-800 leading-relaxed">{currentStep.situation}</h3>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {currentStep.options.map((option, i) => {
          const isSelected = selectedOption === i;
          let cls = "border-zinc-200 bg-white text-zinc-700 hover:border-blue-200 hover:bg-blue-50/50";

          if (isAnswered) {
            if (option.correct) cls = "border-emerald-400 bg-emerald-50 text-emerald-800";
            else if (isSelected) cls = "border-rose-400 bg-rose-50 text-rose-800";
            else cls = "border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50";
          }

          return (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              disabled={isAnswered}
              className={`w-full text-start rounded-xl border-2 p-4 font-bold transition-all ${cls}`}
            >
              <span className="text-base">{option.text}</span>
              {isAnswered && isSelected && (
                <div className={`mt-2 text-sm font-semibold flex items-start gap-1.5 ${
                  option.correct ? "text-emerald-600" : "text-rose-600"
                }`}>
                  {option.correct ? <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" /> : <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />}
                  {option.feedback}
                </div>
              )}
              {isAnswered && !isSelected && option.correct && (
                <div className="mt-2 text-sm font-semibold text-emerald-600 flex items-start gap-1.5">
                  <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" />
                  {option.feedback}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={nextStep}
            className="rounded-xl bg-blue-600 px-8 py-3 text-lg font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:scale-105 active:scale-95"
          >
            {currentIndex + 1 < steps.length ? "الموقف التالي" : "عرض النتيجة"}
          </button>
        </div>
      )}
    </div>
  );
}
