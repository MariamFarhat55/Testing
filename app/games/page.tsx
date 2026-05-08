import type { Metadata } from "next";

import { gamesSeedData } from "@/lib/games-data";
import GamesPageClient from "./GamesPageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "الألعاب التعليمية | منصة سريان",
  description:
    "أنشطة تفاعلية تعليمية مصممة لتثبيت المفاهيم بأسلوب ممتع وجذاب.",
};

export default function GamesPage() {
  // Use the new seed data directly
  const publishedGames = gamesSeedData.filter((g) => g.isPublished);

  return <GamesPageClient initialGames={publishedGames} />;
}
