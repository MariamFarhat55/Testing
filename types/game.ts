/** Difficulty levels for educational games */
export type GameDifficulty = "easy" | "medium" | "hard";

/** Category types for educational games */
export type GameCategory =
  | "vocabulary"
  | "math"
  | "science"
  | "logic"
  | "memory"
  | "general";

/** Core Game interface used across the application */
export interface Game {
  id: number;
  title: string;
  description: string;
  slug: string;
  difficulty: GameDifficulty;
  category: GameCategory;
  link: string;
  imagePath: string | null;
  order: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

/** Shape returned from the public API (subset of Game) */
export interface PublicGameItem {
  id: number;
  title: string;
  description: string;
  slug: string;
  difficulty: GameDifficulty;
  category: GameCategory;
  link: string;
  imagePath: string | null;
}

export type GameProvider = "native" | "wordwall" | "learningapps" | "educaplay" | "h5p";

export type GameType =
  | "matching"
  | "open-box"
  | "missing-word"
  | "true-false"
  | "quiz"
  | "word-order"
  | "sentence-order"
  | "classification"
  | "random-wheel"
  | "flash-cards"
  | "memory"
  | "maze"
  | "sorting"
  | "scenario"
  | "memory-flip"
  | "rapid-fire"
  | "maze-quiz"
  | "labeling";

export type EducationalGame = {
  id: string;
  title: string;
  description: string;
  provider: GameProvider;
  gameType: GameType;
  embedUrl: string;
  thumbnailUrl?: string;
  subject: string;
  grade: string;
  term: string;
  lessonTitle: string;
  curriculumUnit?: string;
  tags: string[];
  difficulty: "easy" | "medium" | "hard";
  isPublished: boolean;
  createdAt: string;
  estimatedTime?: string;
  gameData?: any; // The raw data used by native games
};

/** Labels for difficulty values (Arabic) */
export const DIFFICULTY_LABELS: Record<GameDifficulty, string> = {
  easy: "سهل",
  medium: "متوسط",
  hard: "صعب",
};

/** Labels for category values (Arabic) */
export const CATEGORY_LABELS: Record<GameCategory, string> = {
  vocabulary: "مفردات",
  math: "رياضيات",
  science: "علوم",
  logic: "تفكير منطقي",
  memory: "ذاكرة",
  general: "عام",
};

/** Tailwind color class per difficulty */
export const DIFFICULTY_COLORS: Record<
  GameDifficulty,
  { bg: string; text: string; border: string; dot: string }
> = {
  easy: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  medium: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  hard: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
};

/** Tailwind color class per category */
export const CATEGORY_COLORS: Record<
  GameCategory,
  { bg: string; text: string; icon: string }
> = {
  vocabulary: { bg: "bg-violet-50", text: "text-violet-700", icon: "📝" },
  math: { bg: "bg-blue-50", text: "text-blue-700", icon: "🧮" },
  science: { bg: "bg-teal-50", text: "text-teal-700", icon: "🔬" },
  logic: { bg: "bg-indigo-50", text: "text-indigo-700", icon: "🧩" },
  memory: { bg: "bg-pink-50", text: "text-pink-700", icon: "🧠" },
  general: { bg: "bg-slate-50", text: "text-slate-700", icon: "🎯" },
};
