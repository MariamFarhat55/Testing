"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { DateSelectArg, EventClickArg } from "@fullcalendar/core";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import CalendarEventModal, { EventCategory, EventDraft } from "./CalendarEventModal";
import { useRouter, usePathname } from "next/navigation";
import { format } from "date-fns";

type CalendarApiEvent = {
  id: number;
  title: string;
  start: string;
  end: string | null;
  allDay: boolean;
  extendedProps: {
    kind: "EXAM" | "EVENT";
    category: EventCategory;
    description?: string | null;
    location?: string | null;
  };
};

function categoryClass(category: EventCategory) {
  if (category === "EXAM") return "fc-event-exam";
  if (category === "ASSIGNMENT") return "fc-event-assignment";
  if (category === "LECTURE") return "fc-event-lecture";
  if (category === "QUIZ") return "fc-event-quiz";
  return "fc-event-regular";
}

const CATEGORY_LABELS: Record<EventCategory, string> = {
  EXAM: "امتحان",
  ASSIGNMENT: "واجب / مهمة",
  LECTURE: "محاضرة",
  QUIZ: "اختبار قصير",
  EVENT: "فعالية",
};

export default function ClassCalendar({
  classId,
  canCreate,
}: {
  classId: number;
  canCreate: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [events, setEvents] = useState<CalendarApiEvent[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<EventDraft>({
    classId: classId,
    category: "EVENT",
    title: "",
    date: undefined,
    startTime: "09:00",
    endTime: "10:00",
  });

  const resetDraft = useCallback(() => {
    setDraft({
      classId: classId,
      category: "EVENT",
      title: "",
      date: undefined,
      startTime: "09:00",
      endTime: "10:00",
    });
    setEditingId(null);
  }, [classId]);

  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch(`/api/classes/${classId}/calendar?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { events: CalendarApiEvent[] };
      setEvents(Array.isArray(data.events) ? data.events : []);
    } catch {
      // silently retry on next interaction
    }
  }, [classId]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const calendarEvents = useMemo(() => {
    return events.map((e) => ({
      id: String(e.id),
      title: e.title,
      start: e.start,
      end: e.end ?? undefined,
      allDay: e.allDay,
      classNames: [categoryClass(e.extendedProps.category ?? e.extendedProps.kind)],
      extendedProps: e.extendedProps,
    }));
  }, [events]);

  const onSelect = useCallback(
    (arg: DateSelectArg) => {
      if (!canCreate) return;
      setEditingId(null);
      const startDate =
        arg.start instanceof Date ? arg.start : new Date(arg.startStr);
      setDraft({
        classId: classId,
        category: "EVENT",
        title: "",
        date: startDate,
        startTime: format(startDate, "HH:mm"),
        endTime: format(new Date(startDate.getTime() + 60 * 60 * 1000), "HH:mm"),
      });
      setOpen(true);
    },
    [canCreate, classId],
  );

  const onEventClick = useCallback(
    (arg: EventClickArg) => {
      const ext = arg.event.extendedProps as any;
      const idRaw = String(arg.event.id);

      if (ext?.isAssignment || idRaw.startsWith("assignment_")) {
        const assignmentId = idRaw.replace("assignment_", "");
        const isStudent = pathname.includes("/student");
        const url = isStudent
          ? `/dashboard/student/classes/${classId}/assignments/${assignmentId}`
          : `/dashboard/classes/${classId}/assignments/${assignmentId}`;
        router.push(url);
        return;
      }

      const id = Number(arg.event.id);

      if (canCreate && Number.isInteger(id) && id > 0) {
        setEditingId(id);
      } else {
        setEditingId(null);
      }

      const start = arg.event.start ?? null;
      const end = arg.event.end ?? null;
      const rawTitle = arg.event.title?.split(" — ")[0] ?? "";

      setDraft({
        classId: classId,
        category: ext?.category ?? (ext?.kind === "EXAM" ? "EXAM" : "EVENT"),
        title: rawTitle,
        date: start ? new Date(start) : undefined,
        startTime: start ? format(start, "HH:mm") : "09:00",
        endTime: end ? format(end, "HH:mm") : "10:00",
      });
      setOpen(true);
    },
    [canCreate, classId, router, pathname],
  );



  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="font-bold text-zinc-900">التقويم الدراسي</h3>
          <p className="text-sm text-zinc-600">
            {canCreate
              ? "يمكنك إنشاء/تعديل/حذف الأحداث."
              : "عرض فقط. الامتحانات والفعاليات تظهر تلقائياً."}
          </p>
        </div>

        {canCreate && (
          <Button
            onClick={() => {
              resetDraft();
              setOpen(true);
            }}
          >
            + إضافة حدث
          </Button>
        )}
      </div>

      <style jsx global>{`
        .fc .fc-toolbar-title {
          font-size: 1rem;
          font-weight: 800;
        }
        .fc-event-exam {
          background: #ef4444 !important;
          border-color: #dc2626 !important;
          color: #fff !important;
        }
        .fc-event-assignment {
          background: #2563eb !important;
          border-color: #1d4ed8 !important;
          color: #fff !important;
        }
        .fc-event-lecture {
          background: #16a34a !important;
          border-color: #15803d !important;
          color: #fff !important;
        }
        .fc-event-quiz {
          background: #f97316 !important;
          border-color: #ea580c !important;
          color: #fff !important;
        }
        .fc-event-regular {
          background: #64748b !important;
          border-color: #475569 !important;
          color: #fff !important;
        }
      `}</style>

      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        selectable={canCreate}
        editable={false}
        select={onSelect}
        eventClick={onEventClick}
        events={calendarEvents}
        height="auto"
      />

      <CalendarEventModal
        open={open}
        onOpenChange={setOpen}
        canWrite={canCreate}
        editingId={editingId}
        draft={draft}
        setDraft={setDraft}
        classes={[{ id: classId, name: "الفصل الحالي", canWrite: true }]}
        onSuccess={fetchEvents}
        onDeleteSuccess={(deletedId: number) => {
          setEvents((prev) => prev.filter((e) => e.id !== deletedId));
        }}
        fixedClassId={classId}
      />
    </Card>
  );
}
