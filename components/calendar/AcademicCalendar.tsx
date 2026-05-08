"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type {
  EventChangeArg,
  EventClickArg,
} from "@fullcalendar/core";
import type { DateClickArg } from "@fullcalendar/interaction";
import { format } from "date-fns";
import { useRouter } from "next/navigation";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import CalendarEventModal, { EventCategory, CalendarClass, EventDraft } from "./CalendarEventModal";

type ApiEvent = {
  id: number;
  title: string;
  start: string;
  end: string | null;
  allDay: boolean;
  extendedProps: {
    classId: number;
    className: string;
    kind: "EXAM" | "EVENT";
    category: EventCategory;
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

export default function AcademicCalendar({
  role,
}: {
  role: "ADMIN" | "TEACHER" | "STUDENT" | string;
}) {
  const router = useRouter();
  const canWrite = role === "ADMIN" || role === "TEACHER";
  const [classes, setClasses] = useState<CalendarClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | "ALL">("ALL");
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<EventDraft>({
    classId: 0,
    category: "EVENT" as EventCategory,
    title: "",
    date: undefined as Date | undefined,
    startTime: "09:00",
    endTime: "10:00",
  });

  const fetchClasses = useCallback(async () => {
    try {
      const res = await fetch("/api/calendar/classes", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { classes: CalendarClass[] };
      const list = Array.isArray(data.classes) ? data.classes : [];
      setClasses(list);

      if (canWrite) {
        const firstWritable = list.find((c) => c.canWrite);
        if (firstWritable) {
          setDraft((d) => (d.classId === 0 ? { ...d, classId: firstWritable.id } : d));
        }
      }
    } catch {
      // will retry on next interaction
    }
  }, [canWrite]);

  const fetchEvents = useCallback(async () => {
    try {
      const qs =
        selectedClassId === "ALL"
          ? ""
          : `?classId=${encodeURIComponent(String(selectedClassId))}`;
      const cacheBuster = `${qs ? "&" : "?"}t=${Date.now()}`;
      const res = await fetch(`/api/calendar/events${qs}${cacheBuster}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { events: ApiEvent[] };
      setEvents(Array.isArray(data.events) ? data.events : []);
    } catch (error) {
      console.error("[Calendar] Fetch error:", error);
    }
  }, [selectedClassId]);

  useEffect(() => {
    void fetchClasses();
  }, [fetchClasses]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const calendarEvents = useMemo(() => {
    const seenIds = new Set<string>();
    return events
      .filter((e) => {
        if (!e.id || seenIds.has(String(e.id))) return false;
        seenIds.add(String(e.id));
        return true;
      })
      .map((e) => ({
        id: String(e.id),
        title: e.extendedProps.className
          ? `${e.title} — ${e.extendedProps.className}`
          : e.title,
        start: e.start,
        end: e.end ?? undefined,
        allDay: e.allDay,
        classNames: [categoryClass(e.extendedProps.category)],
        extendedProps: e.extendedProps,
      }));
  }, [events]);



  const openEdit = useCallback((arg: EventClickArg) => {
    const idRaw = String(arg.event.id);
    const ext = arg.event.extendedProps as any;

    if (ext.isAssignment || idRaw.startsWith("assignment_")) {
      const assignmentId = idRaw.replace("assignment_", "");
      const url = role === "STUDENT" 
        ? `/dashboard/student/classes/${ext.classId}/assignments/${assignmentId}`
        : `/dashboard/classes/${ext.classId}/assignments/${assignmentId}`;
      router.push(url);
      return;
    }

    const id = Number(arg.event.id);
    if (!Number.isInteger(id) || id <= 0) return;
    
    setEditingId(id);
    const start = arg.event.start ?? null;
    const end = arg.event.end ?? null;
    // Get the raw title (before " — ClassName" suffix)
    const rawTitle = arg.event.title?.split(" — ")[0] ?? "";
    setDraft({
      classId: Number(ext.classId) || 0,
      category: (ext.category as EventCategory) || "EVENT",
      title: rawTitle,
      date: start ? new Date(start) : undefined,
      startTime: start ? format(start, "HH:mm") : "09:00",
      endTime: end ? format(end, "HH:mm") : "10:00",
    });
    setDialogOpen(true);
  }, [role, router]);

  const onEventChange = useCallback(
    async (arg: EventChangeArg) => {
      if (!canWrite) return;
      
      const idRaw = String(arg.event.id);
      const ext = arg.event.extendedProps as any;
      if (ext.isAssignment || idRaw.startsWith("assignment_")) {
        // Assignments cannot be dragged in the calendar to change due date yet
        arg.revert();
        return;
      }

      const id = Number(arg.event.id);
      if (!Number.isInteger(id) || id <= 0) return;

      const start = arg.event.start?.toISOString() ?? null;
      const end = arg.event.end?.toISOString() ?? null;

      if (!start) {
        arg.revert();
        return;
      }

      // If end exists, it must be after start
      if (end && end <= start) {
        arg.revert();
        return;
      }

      const res = await fetch(`/api/calendar/events/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ start, end }),
      });

      if (!res.ok) {
        arg.revert();
        return;
      }

      // Update the event in local state directly instead of re-fetching.
      // Re-fetching would create new event objects, causing FullCalendar to
      // detect a change and fire eventChange again, creating an infinite loop.
      setEvents((prev) =>
        prev.map((e) =>
          e.id === id ? { ...e, start: start, end: end } : e,
        ),
      );
    },
    [canWrite],
  );

  return (
    <Card className="p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-zinc-900">التقويم الدراسي</h3>
          <p className="text-sm text-zinc-600">
            {canWrite
              ? "يمكنك إنشاء/تعديل/حذف الأحداث. ستظهر تلقائياً للطلاب."
              : "عرض فقط. يمكنك مشاهدة جميع الأحداث الخاصة بفصولك."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[220px]">
            <Select
              value={selectedClassId === "ALL" ? "ALL" : String(selectedClassId)}
              onValueChange={(v) =>
                setSelectedClassId(v === "ALL" ? "ALL" : Number(v))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر الفصل" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">كل الفصول</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {canWrite ? (
            <Button
              onClick={() => {
                setEditingId(null);
                setDraft((d) => ({
                  ...d,
                  title: "",
                  category: "EVENT",
                  date: undefined,
                  startTime: "09:00",
                  endTime: "10:00",
                }));
                setDialogOpen(true);
              }}
            >
              + إضافة حدث
            </Button>
          ) : null}
        </div>
      </div>

      {/* Color legend */}
      <div className="mb-3 flex flex-wrap gap-3 text-xs font-semibold">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#ef4444" }} />
          امتحان
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#2563eb" }} />
          واجب
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#16a34a" }} />
          محاضرة
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#f97316" }} />
          اختبار
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#64748b" }} />
          فعالية
        </span>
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
        /* Fix for potential drag and drop issues on specific days */
        .fc-daygrid-day {
          position: relative;
          z-index: 1;
        }
        .fc-daygrid-day:hover {
          z-index: 2;
        }
        .fc-event {
          z-index: 5 !important;
          cursor: grab !important;
        }
        .fc-event:active {
          cursor: grabbing !important;
        }
        /* Ensure day frame is always droppable */
        .fc-daygrid-day-frame {
          pointer-events: auto !important;
          position: relative;
        }
        /* Prevent day number links from intercepting drag-and-drop events */
        .fc-daygrid-day-top {
          pointer-events: none;
          position: relative;
          z-index: 3;
        }
        .fc-daygrid-day-number {
          pointer-events: auto;
        }
        /* Ensure the day body area (where events drop) is always accessible */
        .fc-daygrid-day-events {
          pointer-events: auto !important;
          position: relative;
          z-index: 2;
        }
        /* Prevent fc-day-today overlay from blocking drops */
        .fc-day-today {
          z-index: auto !important;
        }
        /* Ensure the more-link popover doesn't permanently cover cells */
        .fc-popover {
          z-index: 1000 !important;
        }
        /* Prevent fc-daygrid-day-bg from blocking pointer events */
        .fc-daygrid-day-bg {
          pointer-events: none !important;
        }
      `}</style>

      {mounted ? (
        <FullCalendar
          key={`calendar-${selectedClassId}`}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          direction="rtl"
          selectable={false}
          editable={canWrite}
          dateClick={(arg: DateClickArg) => {
            if (!canWrite) return;
            const clickedDate = arg.date;
            setEditingId(null);
            setDraft((d) => ({
              ...d,
              title: "",
              category: "EVENT" as EventCategory,
              date: clickedDate,
              startTime: "09:00",
              endTime: "10:00",
            }));
            setDialogOpen(true);
          }}
          eventClick={openEdit}
          eventChange={onEventChange}
          events={calendarEvents}
          height="auto"
          eventStartEditable={canWrite}
          eventDurationEditable={false}
        />
      ) : (
        <div className="h-[400px] flex items-center justify-center text-zinc-500">جاري تحميل التقويم...</div>
      )}

      <CalendarEventModal
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        canWrite={canWrite}
        editingId={editingId}
        draft={draft}
        setDraft={setDraft}
        classes={classes}
        onSuccess={fetchEvents}
        onDeleteSuccess={(deletedId: number) => {
          setEvents((prev) => prev.filter((e) => e.id !== deletedId));
        }}
      />
    </Card>
  );
}
