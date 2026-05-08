"use client";

import { useState } from "react";
import AddAssignmentForm from "./AddAssignmentForm";
import AddPdfAssignmentForm from "./AddPdfAssignmentForm";

export default function AssignmentTypeSwitcher({ classId }: { classId: number }) {
  const [type, setType] = useState<"MANUAL" | "PDF">("MANUAL");

  return (
    <div className="space-y-6">
      <div className="flex bg-gray-100 p-1 rounded-lg w-fit mb-6">
        <button
          onClick={() => setType("MANUAL")}
          className={`px-4 py-2 rounded-md text-sm font-bold transition-colors ${
            type === "MANUAL" ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          كتابة يدوية
        </button>
        <button
          onClick={() => setType("PDF")}
          className={`px-4 py-2 rounded-md text-sm font-bold transition-colors ${
            type === "PDF" ? "bg-white text-blue-700 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          رفع واجب PDF
        </button>
      </div>

      {type === "MANUAL" ? (
        <AddAssignmentForm classId={classId} />
      ) : (
        <AddPdfAssignmentForm classId={classId} />
      )}
    </div>
  );
}
