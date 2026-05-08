"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { markAttendanceAction } from "@/app/(dashboard)/dashboard/classes/[id]/attendance-actions";
import { toast } from "sonner";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";

interface MarkAttendanceButtonProps {
  studentId: number;
  classId: number;
  studentName: string;
  remainingBalance: number;
}

export function MarkAttendanceButton({
  studentId,
  classId,
  studentName,
  remainingBalance,
}: MarkAttendanceButtonProps) {
  const [loading, setLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleMarkAttendance = async () => {
    if (remainingBalance <= 0) {
      toast.error("رصيد الطالب 0. لا يمكن تسجيل الحضور.");
      return;
    }

    setLoading(true);
    try {
      const result = await markAttendanceAction(studentId, classId);
      if (result.success) {
        toast.success(`تم تسجيل حضور ${studentName} بنجاح.`);
        setIsDone(true);
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  };

  if (isDone) {
    return (
      <div className="flex items-center text-green-600 text-sm font-bold bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
        <CheckCircle className="h-4 w-4 ml-2" />
        تم التسجيل
      </div>
    );
  }

  return (
    <Button
      onClick={handleMarkAttendance}
      disabled={loading || remainingBalance <= 0}
      variant={remainingBalance <= 0 ? "outline" : "default"}
      size="sm"
      className={remainingBalance <= 0 ? "text-gray-400 border-gray-200" : "bg-green-600 hover:bg-green-700 text-white"}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin ml-2" />
      ) : remainingBalance <= 0 ? (
        <AlertCircle className="h-4 w-4 ml-2" />
      ) : (
        <CheckCircle className="h-4 w-4 ml-2" />
      )}
      {remainingBalance <= 0 ? "لا يوجد رصيد" : "تسجيل حضور"}
    </Button>
  );
}
