"use client";

import { useState } from "react";
import { DIFFICULTY_LABELS } from "@/types/game";
import type { EducationalGame } from "@/types/game";
import { Clock, Gamepad2, Star } from "lucide-react";

import QuizGame from "./QuizGame";
import TrueFalseGame from "./TrueFalseGame";
import MatchingGame from "./MatchingGame";
import MissingWordGame from "./MissingWordGame";
import WordOrderGame from "./WordOrderGame";
import FlashcardsGame from "./FlashcardsGame";
import SortingGame from "./SortingGame";
import ScenarioGame from "./ScenarioGame";
import MemoryFlipGame from "./MemoryFlipGame";
import RapidFireGame from "./RapidFireGame";
import MazeQuizGame from "./MazeQuizGame";
import LabelingGame from "./LabelingGame";

const GAME_TYPE_LABELS: Record<string, string> = {
  quiz: "اختبار متعدد الخيارات",
  "true-false": "صواب أو خطأ",
  matching: "مطابقة العناصر",
  "missing-word": "الكلمة المفقودة",
  "word-order": "ترتيب تسلسلي",
  "sentence-order": "ترتيب تسلسلي",
  "flash-cards": "بطاقات تعليمية",
  sorting: "فرز وتصنيف",
  scenario: "سيناريو تفاعلي",
  "memory-flip": "ذاكرة البطاقات",
  "rapid-fire": "تحدي سريع",
  "maze-quiz": "متاهة الأسئلة",
  labeling: "تسمية العناصر",
};

export default function NativeGameEngine({ game }: { game: EducationalGame }) {
  const [hasStarted, setHasStarted] = useState(false);

  if (!hasStarted) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-gradient-to-br from-zinc-50 via-white to-zinc-50 h-full min-h-[480px]">
        {/* Game icon */}
        <div className="mb-6 rounded-2xl border border-blue-200/60 bg-blue-50 p-4">
          <Gamepad2 className="h-10 w-10 text-blue-600" />
        </div>

        <h2 className="text-2xl font-black text-zinc-800 mb-2">{game.title}</h2>
        <p className="text-zinc-500 mb-6 max-w-md leading-relaxed">{game.description}</p>

        {/* Game info badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-600">
            <Star className="h-3 w-3" />
            {DIFFICULTY_LABELS[game.difficulty]}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-600">
            {GAME_TYPE_LABELS[game.gameType] || game.gameType}
          </span>
          {game.estimatedTime && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-600">
              <Clock className="h-3 w-3" />
              {game.estimatedTime}
            </span>
          )}
        </div>

        <button
          onClick={() => setHasStarted(true)}
          className="rounded-xl bg-blue-600 px-10 py-3.5 text-lg font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:scale-105 hover:shadow-md active:scale-95"
        >
          ابدأ اللعبة
        </button>
      </div>
    );
  }

  const renderGame = () => {
    switch (game.gameType) {
      case "quiz":
        return <QuizGame data={game.gameData} />;
      case "true-false":
        return <TrueFalseGame data={game.gameData} />;
      case "matching":
        return <MatchingGame data={game.gameData} />;
      case "missing-word":
        return <MissingWordGame data={game.gameData} />;
      case "word-order":
      case "sentence-order":
        return <WordOrderGame data={game.gameData} />;
      case "flash-cards":
        return <FlashcardsGame data={game.gameData} />;
      case "sorting":
        return <SortingGame data={game.gameData} />;
      case "scenario":
        return <ScenarioGame data={game.gameData} />;
      case "memory-flip":
        return <MemoryFlipGame data={game.gameData} />;
      case "rapid-fire":
        return <RapidFireGame data={game.gameData} />;
      case "maze-quiz":
        return <MazeQuizGame data={game.gameData} />;
      case "labeling":
        return <LabelingGame data={game.gameData} />;
      default:
        return (
          <div className="p-10 text-center">
            <p className="text-red-500 font-bold">
              هذا النوع من الألعاب غير مدعوم حالياً: {game.gameType}
            </p>
          </div>
        );
    }
  };

  return (
    <div className="relative w-full h-full min-h-[480px] bg-white flex flex-col">
      <div className="flex-1 flex flex-col p-4 sm:p-2">{renderGame()}</div>
    </div>
  );
}
