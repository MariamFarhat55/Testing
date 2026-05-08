import { prisma } from "@/lib/db";
import type { CalendarEventCategory, CalendarEventKind } from "@prisma/client";

export type CalendarEventInput = {
  classId: number;
  createdById?: number;
  kind: CalendarEventKind;
  category?: CalendarEventCategory;
  title: string;
  description?: string;
  startAt: Date;
  endAt?: Date;
  allDay?: boolean;
  location?: string;
};

export async function listClassCalendarEvents(classId: number) {
  return prisma.academicCalendarEvent.findMany({
    where: { classId, deletedAt: null },
    orderBy: { startAt: "asc" },
  });
}

export async function createClassCalendarEvent(input: CalendarEventInput) {
  try {
    return await prisma.academicCalendarEvent.create({
      data: {
        classId: input.classId,
        createdById: input.createdById,
        kind: input.kind,
        category: input.category ?? (input.kind === "EXAM" ? "EXAM" : "EVENT"),
        title: input.title,
        description: input.description,
        startAt: input.startAt,
        endAt: input.endAt,
        allDay: input.allDay ?? false,
        location: input.location,
      },
    });
  } catch (error) {
    console.error("Error creating calendar event:", error);
    throw error;
  }
}

export async function updateClassCalendarEvent(
  id: number,
  input: Partial<Omit<CalendarEventInput, "classId">>,
) {
  return prisma.academicCalendarEvent.update({
    where: { id },
    data: {
      ...(input.createdById !== undefined ? { createdById: input.createdById } : {}),
      ...(input.kind !== undefined ? { kind: input.kind } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
      ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
      ...(input.allDay !== undefined ? { allDay: input.allDay } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
    },
  });
}

export async function deleteClassCalendarEvent(id: number) {
  return prisma.academicCalendarEvent.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

