"use client";

import { useCallback, useState, useEffect } from "react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type EventCategory = "EXAM" | "ASSIGNMENT" | "LECTURE" | "QUIZ" | "EVENT";

export type CalendarClass = {
  id: number;
  name: string;
  canWrite: boolean;
};

export type EventDraft = {
  classId: number;
  category: EventCategory;
  title: string;
  date: Date | undefined;
  startTime: string;
  endTime: string;
};

const CATEGORY_LABELS: Record<EventCategory, string> = {
  EXAM: "امتحان",
  ASSIGNMENT: "واجب / مهمة",
  LECTURE: "محاضرة",
  QUIZ: "اختبار قصير",
  EVENT: "فعالية",
};

interface CalendarEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canWrite: boolean;
  editingId: number | null;
  draft: EventDraft;
  setDraft: React.Dispatch<React.SetStateAction<EventDraft>>;
  classes: CalendarClass[];
  onSuccess: () => void;
  onDeleteSuccess?: (deletedId: number) => void;
  fixedClassId?: number;
}

export default function CalendarEventModal({
  open,
  onOpenChange,
  canWrite,
  editingId,
  draft,
  setDraft,
  classes,
  onSuccess,
  onDeleteSuccess,
  fixedClassId,
}: CalendarEventModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [errors, setErrors] = useState<{
    classId?: string;
    title?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
  }>({});

  const clearErrors = useCallback(() => {
    setErrors({});
    setSubmitError("");
  }, []);

  useEffect(() => {
    if (!open) {
      clearErrors();
    }
  }, [open, clearErrors]);

  const validateDraft = useCallback(() => {
    if (!canWrite) return { ok: false, nextErrors: {} as typeof errors };

    const nextErrors: typeof errors = {};
    if (!draft.classId) nextErrors.classId = "اختر الفصل.";
    if (!draft.title.trim()) nextErrors.title = "العنوان مطلوب.";
    if (!draft.date) nextErrors.date = "اختر تاريخ الحدث.";

    if (!draft.startTime) nextErrors.startTime = "وقت البداية مطلوب.";
    if (!draft.endTime) nextErrors.endTime = "وقت النهاية مطلوب.";
    if (draft.endTime && draft.startTime && draft.endTime <= draft.startTime) {
      nextErrors.endTime = "وقت النهاية يجب أن يكون بعد وقت البداية.";
    }

    return { ok: Object.keys(nextErrors).length === 0, nextErrors };
  }, [canWrite, draft]);

  function buildDateTimeISO(date: Date, time: string): string {
    const [hh, mm] = time.split(":").map((x) => Number(x));
    const local = new Date(date);
    local.setHours(Number.isFinite(hh) ? hh : 0, Number.isFinite(mm) ? mm : 0, 0, 0);
    return local.toISOString();
  }

  const save = useCallback(async () => {
    if (!canWrite) return;
    setSubmitError("");
    const { ok, nextErrors } = validateDraft();
    if (!ok) {
      setErrors(nextErrors);
      return;
    }
    if (!draft.date) return;

    const start = buildDateTimeISO(draft.date, draft.startTime);
    const end = buildDateTimeISO(draft.date, draft.endTime);
    if (end <= start) {
      setErrors((e) => ({
        ...e,
        endTime: "وقت النهاية يجب أن يكون بعد وقت البداية.",
      }));
      return;
    }

    const payload = {
      classId: draft.classId,
      category: draft.category,
      title: draft.title.trim(),
      start,
      end,
      allDay: false,
      description: null,
      location: null,
    };

    setSubmitting(true);

    try {
      let res: Response;
      if (editingId) {
        res = await fetch(`/api/calendar/events/${editingId}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch("/api/calendar/events", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setSubmitError(data?.message || "تعذر حفظ الحدث حالياً.");
        return;
      }

      onOpenChange(false);
      onSuccess();
    } catch {
      setSubmitError("تعذر الاتصال بالخادم. حاول مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  }, [canWrite, draft, editingId, onSuccess, onOpenChange, validateDraft]);

  const remove = useCallback(async () => {
    if (!canWrite || !editingId) return;
    setSubmitError("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/calendar/events/${editingId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setSubmitError(data?.message || "تعذر حذف الحدث حالياً.");
        return;
      }
      onOpenChange(false);
      if (onDeleteSuccess) {
        onDeleteSuccess(editingId);
      }
      onSuccess();
    } catch {
      setSubmitError("تعذر الاتصال بالخادم.");
    } finally {
      setSubmitting(false);
    }
  }, [canWrite, editingId, onSuccess, onDeleteSuccess, onOpenChange]);

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) {
          clearErrors();
        }
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {editingId ? "تعديل الحدث" : "إنشاء حدث جديد"}
          </DialogTitle>
        </DialogHeader>

        {submitError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {submitError}
          </div>
        ) : null}

        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-zinc-800">
                الفصل <span className="text-rose-600">*</span>
              </Label>
              <Select
                value={draft.classId ? String(draft.classId) : ""}
                onValueChange={(v) => {
                  setDraft((d) => ({ ...d, classId: Number(v) }));
                  setErrors((e) => ({ ...e, classId: undefined }));
                }}
                disabled={!canWrite || Boolean(editingId) || Boolean(fixedClassId)}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="اختر الفصل" />
                </SelectTrigger>
                <SelectContent>
                  {classes
                    .filter((c) => (canWrite ? c.canWrite : true))
                    .map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {errors.classId ? (
                <p className="text-xs font-semibold text-rose-600">
                  {errors.classId}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-zinc-800">
                نوع الحدث <span className="text-rose-600">*</span>
              </Label>
              <Select
                value={draft.category}
                onValueChange={(v) =>
                  setDraft((d) => ({
                    ...d,
                    category: (v as EventCategory) || "EVENT",
                  }))
                }
                disabled={!canWrite}
              >
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="اختر النوع" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold text-zinc-800">
              عنوان الحدث <span className="text-rose-600">*</span>
            </Label>
            <Input
              className="h-11 rounded-xl"
              value={draft.title}
              onChange={(e) => {
                setDraft((d) => ({ ...d, title: e.target.value }));
                setErrors((er) => ({ ...er, title: undefined }));
              }}
              placeholder="مثال: امتحان الوحدة الثالثة"
              disabled={!canWrite}
            />
            {errors.title ? (
              <p className="text-xs font-semibold text-rose-600">
                {errors.title}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2 md:col-span-1">
              <Label className="text-sm font-semibold text-zinc-800">
                التاريخ <span className="text-rose-600">*</span>
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-11 w-full justify-between rounded-xl",
                      !draft.date && "text-zinc-500",
                    )}
                    disabled={!canWrite}
                  >
                    {draft.date ? format(draft.date, "yyyy-MM-dd") : "اختر تاريخاً"}
                    <span className="text-zinc-400">📅</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={draft.date}
                    onSelect={(date) => {
                      setDraft((d) => ({ ...d, date: date ?? undefined }));
                      setErrors((e) => ({ ...e, date: undefined }));
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.date ? (
                <p className="text-xs font-semibold text-rose-600">
                  {errors.date}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-zinc-800">
                وقت البداية <span className="text-rose-600">*</span>
              </Label>
              <Input
                type="time"
                className="h-11 rounded-xl"
                value={draft.startTime}
                onChange={(e) => {
                  setDraft((d) => ({ ...d, startTime: e.target.value }));
                  setErrors((er) => ({
                    ...er,
                    startTime: undefined,
                    endTime: undefined,
                  }));
                }}
                disabled={!canWrite}
              />
              {errors.startTime ? (
                <p className="text-xs font-semibold text-rose-600">
                  {errors.startTime}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-zinc-800">
                وقت النهاية <span className="text-rose-600">*</span>
              </Label>
              <Input
                type="time"
                className="h-11 rounded-xl"
                value={draft.endTime}
                onChange={(e) => {
                  setDraft((d) => ({ ...d, endTime: e.target.value }));
                  setErrors((er) => ({ ...er, endTime: undefined }));
                }}
                disabled={!canWrite}
              />
              {errors.endTime ? (
                <p className="text-xs font-semibold text-rose-600">
                  {errors.endTime}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            className="h-11 rounded-xl"
            disabled={submitting}
          >
            إلغاء
          </Button>
          {canWrite && editingId ? (
            <Button
              variant="destructive"
              onClick={remove}
              className="h-11 rounded-xl"
              disabled={submitting}
            >
              حذف الحدث
            </Button>
          ) : null}
          {canWrite ? (
            <Button
              onClick={save}
              className="h-11 rounded-xl"
              disabled={submitting}
            >
              {submitting ? "جارِ الحفظ..." : "حفظ الحدث"}
            </Button>
          ) : null}
        </DialogFooter>

        <div className="mt-2 text-xs text-zinc-500">
          الحقول المطلوبة مميزة بـ{" "}
          <span className="font-bold text-rose-600">*</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
