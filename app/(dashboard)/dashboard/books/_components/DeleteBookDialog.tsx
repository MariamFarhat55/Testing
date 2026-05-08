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

type DeleteBookDialogProps = {
  bookId: number;
  bookTitle: string;
  action: (formData: FormData) => Promise<void>;
};

export default function DeleteBookDialog({
  bookId,
  bookTitle,
  action,
}: DeleteBookDialogProps) {
  const formId = `delete-book-${bookId}`;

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
            تأكيد حذف الكتاب
          </AlertDialogTitle>
          <AlertDialogDescription>
            سيتم حذف الكتاب "{bookTitle}" من العرض بشكل آمن (حذف ناعم)، ويمكن
            استخدامه داخلياً عند الحاجة لاحقاً.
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
        <input type="hidden" name="id" value={bookId} />
      </form>
    </AlertDialog>
  );
}
