"use client";

import { deleteClassAction } from "./actions";

export default function DeleteButton({ id }) {
  return (
    <form action={deleteClassAction}>
      <input type="hidden" name="id" value={id} />

      <button
        type="submit"
        onClick={(e) => {
          if (!confirm("هل أنت متأكد من حذف هذا الفصل؟")) {
            e.preventDefault();
          }
        }}
        className="bg-red-50 hover:bg-red-100 text-red-600 p-2.5 rounded-lg border border-red-100"
      >
        حذف
      </button>
    </form>
  );
}