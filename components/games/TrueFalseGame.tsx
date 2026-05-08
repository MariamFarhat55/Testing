"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, RefreshCw, ChevronRight } from "lucide-react";

export default function TrueFalseGame({ data }: { data: any }) {
  const questions = data?.questions || [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<boolean | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  const currentQuestion = questions[currentIndex];

  const handleAnswer = (answer: boolean) => {
    if (isAnswered) return;
    
    setSelectedAnswer(answer);
    setIsAnswered(true);

    if (answer === currentQuestion.isTrue) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
    } else {
      setShowResult(true);
    }
  };

  const restart = () => {
    setCurrentIndex(0);
    setScore(0);
    setShowResult(false);
    setSelectedAnswer(null);
    setIsAnswered(false);
  };

  if (!currentQuestion && !showResult) return <div>لا توجد أسئلة.</div>;

  if (showResult) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <h2 className="text-3xl font-black text-zinc-800 mb-4">النتيجة النهائية</h2>
        <div className="text-5xl font-bold text-blue-600 mb-6">
          {score} / {questions.length}
        </div>
        <p className="text-zinc-500 mb-8">
          {score === questions.length ? "ممتاز! إجاباتك كلها صحيحة." : "حاول مرة أخرى لتحسين نتيجتك."}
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

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full pt-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="text-sm font-bold text-zinc-500">
          سؤال {currentIndex + 1} من {questions.length}
        </span>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">
          النقاط: {score}
        </span>
      </div>

      <div className="mb-8 rounded-2xl bg-zinc-50 p-8 md:p-6 text-center border border-zinc-100 shadow-sm">
        <h3 className="text-2xl font-bold text-zinc-800 md:text-xl leading-relaxed">
          {currentQuestion.statement}
        </h3>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-1">
        <button
          onClick={() => handleAnswer(true)}
          disabled={isAnswered}
          className={`relative flex items-center justify-center p-6 rounded-xl border-2 text-xl font-black transition-all ${
            !isAnswered
              ? "border-zinc-200 bg-emerald-50 text-emerald-600 hover:border-emerald-300 hover:bg-emerald-100"
              : selectedAnswer === true
              ? currentQuestion.isTrue
                ? "border-emerald-500 bg-emerald-100 text-emerald-800"
                : "border-rose-500 bg-rose-50 text-rose-800"
              : currentQuestion.isTrue
              ? "border-emerald-500 bg-emerald-100 text-emerald-800"
              : "border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50 cursor-not-allowed"
          }`}
        >
          صواب
          {isAnswered && currentQuestion.isTrue && <CheckCircle2 className="absolute end-4 h-6 w-6 text-emerald-600" />}
          {isAnswered && selectedAnswer === true && !currentQuestion.isTrue && <XCircle className="absolute end-4 h-6 w-6 text-rose-600" />}
        </button>

        <button
          onClick={() => handleAnswer(false)}
          disabled={isAnswered}
          className={`relative flex items-center justify-center p-6 rounded-xl border-2 text-xl font-black transition-all ${
            !isAnswered
              ? "border-zinc-200 bg-rose-50 text-rose-600 hover:border-rose-300 hover:bg-rose-100"
              : selectedAnswer === false
              ? !currentQuestion.isTrue
                ? "border-emerald-500 bg-emerald-100 text-emerald-800"
                : "border-rose-500 bg-rose-50 text-rose-800"
              : !currentQuestion.isTrue
              ? "border-emerald-500 bg-emerald-100 text-emerald-800"
              : "border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50 cursor-not-allowed"
          }`}
        >
          خطأ
          {isAnswered && !currentQuestion.isTrue && <CheckCircle2 className="absolute end-4 h-6 w-6 text-emerald-600" />}
          {isAnswered && selectedAnswer === false && currentQuestion.isTrue && <XCircle className="absolute end-4 h-6 w-6 text-rose-600" />}
        </button>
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
