"use client";

export default function ArchiveActions({
  paperId,
  onRestore,
  onPermanentDelete,
}: {
  paperId: string;
  onRestore: (formData: FormData) => void;
  onPermanentDelete: (formData: FormData) => void;
}) {
  return (
    <>
      <form action={onRestore}>
        <input type="hidden" name="id" value={paperId} />
        <button
          type="submit"
          className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
        >
          استرجاع
        </button>
      </form>
      <form
        action={onPermanentDelete}
        onSubmit={(e) => {
          if (
            !window.confirm(
              "هل أنت متأكد من الحذف النهائي؟ لا يمكن التراجع عن هذا الإجراء.",
            )
          ) {
            e.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={paperId} />
        <button
          type="submit"
          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
        >
          حذف نهائي
        </button>
      </form>
    </>
  );
}
