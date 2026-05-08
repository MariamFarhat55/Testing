import { NextResponse } from "next/server";

import { listPublishedGames } from "@/lib/games";
import type { PublicGameItem, GameDifficulty, GameCategory } from "@/types/game";

/**
 * Maps a numeric game-id to a stable mock difficulty + category.
 * When the DB adds these columns later the mapping can be dropped.
 */
const MOCK_META: Record<number, { difficulty: GameDifficulty; category: GameCategory; description: string }> = {};

function getMockMeta(id: number): { difficulty: GameDifficulty; category: GameCategory; description: string } {
  if (MOCK_META[id]) return MOCK_META[id];

  const difficulties: GameDifficulty[] = ["easy", "medium", "hard"];
  const categories: GameCategory[] = ["vocabulary", "math", "science", "logic", "memory", "general"];
  const descriptions = [
    "لعبة تعليمية تفاعلية تساعدك على تقوية مهاراتك بأسلوب ممتع وجذاب.",
    "تحدَّ نفسك واختبر معلوماتك من خلال مراحل متدرجة الصعوبة.",
    "نشاط تعليمي تفاعلي مصمم لتعزيز الفهم وتثبيت المعلومات.",
    "تمرّن على المفاهيم الأساسية بطريقة مسلية ومبتكرة.",
    "لعبة ذكاء تساعدك على تنمية التفكير النقدي وحل المشكلات.",
    "استكشف المعرفة بأسلوب تفاعلي مع تعليقات فورية.",
  ];

  const meta = {
    difficulty: difficulties[id % difficulties.length],
    category: categories[id % categories.length],
    description: descriptions[id % descriptions.length],
  };
  MOCK_META[id] = meta;
  return meta;
}

function slugify(name: string, id: number): string {
  return `game-${id}`;
}

export async function GET() {
  try {
    const rows = await listPublishedGames();

    const games: PublicGameItem[] = rows.map((row) => {
      const mock = getMockMeta(row.id);
      return {
        id: row.id,
        title: row.name,
        description: mock.description,
        slug: slugify(row.name, row.id),
        difficulty: mock.difficulty,
        category: mock.category,
        link: row.link,
        imagePath: row.imagePath,
      };
    });

    return NextResponse.json({ games }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "تعذر تحميل الألعاب", games: [] },
      { status: 500 },
    );
  }
}
