"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, RefreshCw, ChevronRight } from "lucide-react";

export default function MissingWordGame({ data }: { data: any }) {
  const items = data?.items || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  const currentItem = items[currentIndex];

  const handleAnswer = (option: string) => {
    if (isAnswered) return;
    
    setSelectedOption(option);
    setIsAnswered(true);

    if (option === currentItem.answer) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentIndex + 1 < items.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setShowResult(true);
    }
  };

  const restart = () => {
    setCurrentIndex(0);
    setScore(0);
    setShowResult(false);
    setSelectedOption(null);
    setIsAnswered(false);
  };

  if (!currentItem && !showResult) return <div>لا توجد أسئلة.</div>;

  if (showResult) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <h2 className="text-3xl font-black text-zinc-800 mb-4">النتيجة النهائية</h2>
        <div className="text-5xl font-bold text-blue-600 mb-6">
          {score} / {items.length}
        </div>
        <p className="text-zinc-500 mb-8">
          {score === items.length ? "ممتاز! إجاباتك كلها صحيحة." : "حاول مرة أخرى لتحسين نتيجتك."}
        </p>
        <button
          onClick={restart}
          className="flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-bold text-white transition-all hover:bg-zinc-800"
        >
          <RefreshCw className="h-4 w-4" /> العب مرة أخرى
        </button>
      </div>
    );
  }

  // Render sentence with blank
  const renderSentence = () => {
    const parts = currentItem.sentence.split("____");
    
    if (parts.length < 2) return <span>{currentItem.sentence}</span>;
    
    return (
      <span className="leading-loose">
        {parts[0]}
        <span className={`inline-block min-w-[100px] border-b-2 px-4 pb-1 mx-2 text-center font-bold ${
          !isAnswered ? "border-zinc-400 text-transparent" :
          selectedOption === currentItem.answer ? "border-emerald-500 text-emerald-600" :
          "border-rose-500 text-rose-600"
        }`}>
          {isAnswered ? selectedOption : "..."}
        </span>
        {parts[1]}
      </span>
    );
  };

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="text-sm font-bold text-zinc-500">
          سؤال {currentIndex + 1} من {items.length}
        </span>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">
          النقاط: {score}
        </span>
      </div>

      <div className="mb-10 rounded-2xl bg-zinc-50 p-8 md:p-6 text-center border border-zinc-100 shadow-sm min-h-[160px] flex items-center justify-center">
        <h3 className="text-2xl font-bold text-zinc-800 md:text-xl leading-relaxed">
          {renderSentence()}
        </h3>
      </div>

      <div className="flex flex-wrap justify-center gap-4">
        {currentItem.options.map((option: string, i: number) => {
          const isCorrect = option === currentItem.answer;
          const isSelected = option === selectedOption;
          
          let btnClass = "border-zinc-200 bg-white text-zinc-700 hover:border-blue-300 hover:bg-blue-50";
          if (isAnswered) {
            if (isCorrect) btnClass = "border-emerald-500 bg-emerald-50 text-emerald-800";
            else if (isSelected && !isCorrect) btnClass = "border-rose-500 bg-rose-50 text-rose-800";
            else btnClass = "border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50 cursor-not-allowed";
          }

          return (
            <button
              key={i}
              onClick={() => handleAnswer(option)}
              disabled={isAnswered}
              className={`relative flex items-center justify-center px-6 py-3 rounded-xl border-2 text-lg font-bold transition-all min-w-[120px] ${btnClass}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-10 flex justify-center animate-in fade-in slide-in-from-bottom-4">
          <button
            onClick={nextQuestion}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 text-lg font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:scale-105 active:scale-95"
          >
            التالي <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
