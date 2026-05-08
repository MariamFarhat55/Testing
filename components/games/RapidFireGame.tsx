"use client";

import { useState, useEffect, useCallback } from "react";
import { Zap } from "lucide-react";
import { GameProgress, LivesIndicator, ScoreBadge, StreakBadge, Timer, CompletionModal, GameHeaderBar } from "./shared";

export default function RapidFireGame({ data }: { data: any }) {
  const questions: { question: string; options: string[]; correctIndex: number }[] = data?.questions || [];
  const timeLimit = data?.timePerQuestion || 15;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timer, setTimer] = useState(timeLimit);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const currentQuestion = questions[currentIndex];

  // Timer countdown
  useEffect(() => {
    if (isAnswered || isFinished || !currentQuestion) return;
    if (timer <= 0) {
      // Time's up = wrong answer
      setIsAnswered(true);
      setLives((l) => l - 1);
      setStreak(0);
      if (lives <= 1) {
        setTimeout(() => setIsFinished(true), 800);
      }
      return;
    }
    const interval = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer, isAnswered, isFinished, currentQuestion, lives]);

  const handleAnswer = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);

    if (index === currentQuestion.correctIndex) {
      const streakBonus = Math.floor(streak / 3);
      setScore((s) => s + 1 + streakBonus);
      setStreak((s) => {
        const newStreak = s + 1;
        setBestStreak((b) => Math.max(b, newStreak));
        return newStreak;
      });
    } else {
      setLives((l) => l - 1);
      setStreak(0);
      if (lives <= 1) {
        setTimeout(() => setIsFinished(true), 800);
      }
    }
  };

  const nextQuestion = () => {
    if (currentIndex + 1 < questions.length && lives > 0) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimer(timeLimit);
    } else {
      setIsFinished(true);
    }
  };

  const restart = () => {
    setCurrentIndex(0);
    setScore(0);
    setLives(3);
    setStreak(0);
    setBestStreak(0);
    setTimer(timeLimit);
    setSelectedOption(null);
    setIsAnswered(false);
    setIsFinished(false);
  };

  if (isFinished || lives <= 0) {
    return <CompletionModal score={score} total={questions.length} onRestart={restart} title="انتهى التحدي!" />;
  }

  if (!currentQuestion) return <div>لا توجد أسئلة.</div>;

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={currentIndex} total={questions.length} />
        <div className="flex items-center gap-3">
          <Timer seconds={timer} />
          <StreakBadge streak={streak} />
          <ScoreBadge score={score} />
          <LivesIndicator lives={lives} />
        </div>
      </GameHeaderBar>

      {/* Rapid fire header */}
      <div className="mb-4 flex items-center justify-center gap-2 text-amber-600">
        <Zap className="h-5 w-5" />
        <span className="text-sm font-black">تحدي سريع! أجب قبل انتهاء الوقت</span>
        <Zap className="h-5 w-5" />
      </div>

      {/* Question */}
      <div className="mb-8 rounded-2xl bg-zinc-50 p-6 text-center border border-zinc-100 shadow-sm">
        <h3 className="text-2xl font-bold text-zinc-800 leading-relaxed md:text-xl">
          {currentQuestion.question}
        </h3>
      </div>

      {/* Options */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
        {currentQuestion.options.map((option, i) => {
          const isCorrect = i === currentQuestion.correctIndex;
          const isSelected = i === selectedOption;

          let cls = "border-zinc-200 bg-white text-zinc-700 hover:border-blue-300 hover:bg-blue-50";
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
              className={`p-4 rounded-xl border-2 text-lg font-bold transition-all ${cls}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {/* Timer ran out feedback */}
      {isAnswered && selectedOption === null && (
        <div className="mt-4 text-center text-rose-600 font-bold animate-pulse">⏰ انتهى الوقت!</div>
      )}

      {isAnswered && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={nextQuestion}
            className="rounded-xl bg-blue-600 px-8 py-3 text-lg font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:scale-105 active:scale-95"
          >
            {currentIndex + 1 < questions.length ? "السؤال التالي ⚡" : "عرض النتيجة"}
          </button>
        </div>
      )}
    </div>
  );
}
