"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { GameProgress, LivesIndicator, ScoreBadge, CompletionModal, GameHeaderBar } from "./shared";

export default function WordOrderGame({ data }: { data: any }) {
  const sentences = data?.sentences || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [availableWords, setAvailableWords] = useState<string[]>([]);
  const [placedWords, setPlacedWords] = useState<string[]>([]);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const currentSentence = sentences[currentIndex];

  // Initialize words for current sentence
  if (currentSentence && availableWords.length === 0 && placedWords.length === 0 && !isAnswered) {
    const shuffled = [...currentSentence.words].sort(() => Math.random() - 0.5);
    // Use setTimeout to avoid state update during render
    setTimeout(() => setAvailableWords(shuffled), 0);
  }

  const handlePlaceWord = (word: string, index: number) => {
    if (isAnswered) return;
    const newAvailable = [...availableWords];
    newAvailable.splice(index, 1);
    setAvailableWords(newAvailable);
    setPlacedWords([...placedWords, word]);
  };

  const handleRemoveWord = (word: string, index: number) => {
    if (isAnswered) return;
    const newPlaced = [...placedWords];
    newPlaced.splice(index, 1);
    setPlacedWords(newPlaced);
    setAvailableWords([...availableWords, word]);
  };

  const checkAnswer = () => {
    if (placedWords.length !== currentSentence.correctOrder.length) return;
    setIsAnswered(true);
    const isCorrect = placedWords.join(" ") === currentSentence.correctOrder.join(" ");
    if (isCorrect) {
      setScore((s) => s + 1);
    } else {
      setLives((l) => l - 1);
    }
  };

  const nextQuestion = () => {
    if (lives <= 0 || currentIndex + 1 >= sentences.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setAvailableWords([]);
    setPlacedWords([]);
    setIsAnswered(false);
  };

  const restart = () => {
    setCurrentIndex(0);
    setScore(0);
    setLives(3);
    setAvailableWords([]);
    setPlacedWords([]);
    setIsAnswered(false);
    setIsFinished(false);
  };

  if (isFinished || lives <= 0) {
    return <CompletionModal score={score} total={sentences.length} onRestart={restart} />;
  }

  if (!currentSentence) return <div>لا توجد أسئلة.</div>;

  const isAllPlaced = placedWords.length === currentSentence.correctOrder.length;
  const isCorrect = isAnswered && placedWords.join(" ") === currentSentence.correctOrder.join(" ");

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-4">
      <GameHeaderBar>
        <GameProgress current={currentIndex} total={sentences.length} />
        <div className="flex items-center gap-3">
          <ScoreBadge score={score} />
          <LivesIndicator lives={lives} />
        </div>
      </GameHeaderBar>

      <div className="mb-4 text-center">
        <p className="font-bold text-zinc-500">رتب العناصر التالية بالترتيب الصحيح</p>
      </div>

      {/* Drop Zone */}
      <div className={`mb-8 flex flex-wrap items-center justify-center gap-2 rounded-2xl p-6 min-h-[100px] border-2 border-dashed transition-all ${
        isAnswered ? (isCorrect ? "border-emerald-400 bg-emerald-50" : "border-rose-400 bg-rose-50") : "border-zinc-300 bg-zinc-50"
      }`}>
        {placedWords.length === 0 && !isAnswered && (
          <span className="text-zinc-400 text-sm">اضغط على العناصر بالأسفل لترتيبها هنا</span>
        )}
        {placedWords.map((word, i) => (
          <button
            key={`placed-${i}`}
            onClick={() => handleRemoveWord(word, i)}
            disabled={isAnswered}
            className={`px-4 py-2 rounded-xl border-2 text-base font-bold shadow-sm transition-all ${
              isAnswered
                ? isCorrect ? "border-emerald-500 bg-emerald-100 text-emerald-800" : "border-rose-500 bg-rose-100 text-rose-800"
                : "border-blue-200 bg-white text-blue-700 hover:border-blue-400 hover:bg-blue-50 hover:-translate-y-1"
            }`}
          >
            {word}
          </button>
        ))}
        {isAnswered && isCorrect && <CheckCircle2 className="w-7 h-7 text-emerald-600 ms-2" />}
      </div>

      {/* Correct answer feedback */}
      {isAnswered && !isCorrect && (
        <div className="mb-6 rounded-xl bg-emerald-50 p-4 border border-emerald-200 text-center">
          <p className="text-sm font-bold text-emerald-700 mb-2">الترتيب الصحيح:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {currentSentence.correctOrder.map((word: string, i: number) => (
              <span key={`correct-${i}`} className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-bold text-sm">
                {word}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Word Pool */}
      {!isAnswered && (
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          {availableWords.map((word, i) => (
            <button
              key={`avail-${i}`}
              onClick={() => handlePlaceWord(word, i)}
              className="px-4 py-2 rounded-xl border-2 border-zinc-200 bg-white text-zinc-700 text-base font-bold shadow-sm transition-all hover:border-zinc-400 hover:bg-zinc-50 hover:-translate-y-1"
            >
              {word}
            </button>
          ))}
        </div>
      )}

      <div className="mt-auto flex justify-center pb-6 gap-4">
        {!isAnswered && isAllPlaced && (
          <button onClick={checkAnswer} className="rounded-xl bg-zinc-900 px-8 py-3 text-base font-bold text-white shadow-sm transition-all hover:bg-zinc-800">
            تحقق من الإجابة
          </button>
        )}
        {isAnswered && (
          <button
            onClick={nextQuestion}
            className="rounded-xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:scale-105 active:scale-95"
          >
            {currentIndex + 1 < sentences.length ? "التالي" : "عرض النتيجة"}
          </button>
        )}
      </div>
    </div>
  );
}
