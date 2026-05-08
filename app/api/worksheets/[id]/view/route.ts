import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { createExternalKey, getExternalWorksheetById } from "@/lib/external-worksheets";

function parseLocalWorksheetId(id: string): number | null {
  const rawId = id.startsWith("local-") ? id.slice("local-".length) : id;
  const paperId = Number(rawId);
  return Number.isInteger(paperId) && paperId > 0 ? paperId : null;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(
  _: Request,
  props: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await props.params;
    const localId = parseLocalWorksheetId(id);

    if (localId) {
      const paper = await prisma.paper.update({
        where: { id: localId },
        data: { views: { increment: 1 } },
        select: { views: true },
      });

      return NextResponse.json({ ok: true, views: paper.views });
    }

    const worksheet = await getExternalWorksheetById(id);

    if (!worksheet || worksheet.status !== "PUBLISHED" || !isHttpUrl(worksheet.fileUrl)) {
      return NextResponse.json(
        { ok: false, message: "Worksheet not found" },
        { status: 404 },
      );
    }

    const key = createExternalKey(worksheet.externalId);
    const stats = await prisma.externalWorksheetStats.upsert({
      where: { externalKey: key },
      create: { externalKey: key, externalId: worksheet.externalId, views: 1 },
      update: { views: { increment: 1 } },
      select: { views: true },
    });

    return NextResponse.json({ ok: true, views: stats.views });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { ok: false, message: "Worksheet not found" },
        { status: 404 },
      );
    }

    console.error("View track error:", error);
    return NextResponse.json(
      { ok: false, message: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await props.params;
    const localId = parseLocalWorksheetId(id);

    if (localId) {
      const paper = await prisma.paper.findFirst({
        where: {
          id: localId,
          deletedAt: null,
          status: "PUBLISHED",
        },
        select: { id: true },
      });

      if (!paper) {
        return new NextResponse("Worksheet not found", { status: 404 });
      }

      await prisma.paper.update({
        where: { id: localId },
        data: { views: { increment: 1 } },
        select: { id: true },
      });

      return NextResponse.redirect(new URL(`/api/papers/${localId}/view`, request.url));
    }

    const worksheet = await getExternalWorksheetById(id);

    if (!worksheet || worksheet.status !== "PUBLISHED" || !isHttpUrl(worksheet.fileUrl)) {
      return new NextResponse("Worksheet not found", { status: 404 });
    }

    const key = createExternalKey(worksheet.externalId);

    await prisma.externalWorksheetStats.upsert({
      where: { externalKey: key },
      create: { externalKey: key, externalId: worksheet.externalId, views: 1 },
      update: { views: { increment: 1 } },
    });

    return NextResponse.redirect(worksheet.fileUrl);
  } catch (error) {
    console.error("View track error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
