"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type DeletePaperDialogProps = {
  paperId: number | string;
  paperTitle: string;
  action: (formData: FormData) => Promise<void> | void;
};

export default function DeletePaperDialog({
  paperId,
  paperTitle,
  action,
}: DeletePaperDialogProps) {
  const formId = `delete-paper-${paperId}`;

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
        >
          حذف
        </button>
      </AlertDialogTrigger>

      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-zinc-900">
            تأكيد حذف الورقة
          </AlertDialogTitle>
          <AlertDialogDescription>
            سيتم حذف الورقة "{paperTitle}" من العرض بشكل آمن (حذف ناعم)، ويمكن
            استعادتها لاحقاً عند الحاجة.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="sm:justify-start sm:space-x-0 sm:space-x-reverse">
          <AlertDialogCancel>إلغاء</AlertDialogCancel>
          <AlertDialogAction asChild>
            <button
              type="submit"
              form={formId}
              className="bg-red-600 hover:bg-red-700"
            >
              تأكيد الحذف
            </button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>

      <form id={formId} action={action}>
        <input type="hidden" name="id" value={paperId} />
      </form>
    </AlertDialog>
  );
}
