"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { getGradeSortOrder } from "@/lib/utils";

interface RawApiBook {
  name: string;
  bookUrl: string;
  category?: { stage?: string; grade?: string; term?: string };
}

interface ManagedBook {
  id: string;
  title: string;
  subject: string;
  stage: string;
  grade: string;
  semester: string;
  fileUrl: string;
  status: "PUBLISHED" | "DRAFT" | "ARCHIVED";
}

type BookOverride = Partial<Pick<ManagedBook, "title" | "subject" | "status">>;

const OVERRIDES_KEY = "ext_book_overrides";

function loadOverrides(): Record<string, BookOverride> {
  try {
    return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveOverrides(data: Record<string, BookOverride>) {
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(data));
}

function parseTitle(name: string): string {
  return name.replace(/_/g, " ").replace(/\.pdf$/i, "").replace(/\.PDF$/i, "").trim();
}

function guessSubject(name: string): string {
  const t = name;
  if (/عرب|لغتي|اللغة_العرب/i.test(t)) return "اللغة العربية";
  if (/رياضيات/i.test(t)) return "الرياضيات";
  if (/علوم/i.test(t)) return "العلوم";
  if (/إنغليزي|انغليزي|اللغة_الإنغليزي/i.test(t)) return "اللغة الإنجليزية";
  if (/إسلامي|اسلامي|الدراسات_الاسلامية|الدراسات_الإسلامية/i.test(t)) return "الدراسات الإسلامية";
  if (/مهارات_حياتية|المهارات_الحياتية_والأسرية|المهارات_الحياتية/i.test(t)) return "المهارات الحياتية";
  if (/اجتماعية/i.test(t)) return "الدراسات الاجتماعية";
  if (/فنية/i.test(t)) return "التربية الفنية";
  if (/تجويد/i.test(t)) return "التجويد";
  if (/رقمية/i.test(t)) return "المهارات الرقمية";
  return "عام";
}

export default function ExternalBooksArchive() {
  const [rawBooks, setRawBooks] = useState<RawApiBook[]>([]);
  const [overrides, setOverrides] = useState<Record<string, BookOverride>>({});
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    setOverrides(loadOverrides());
    fetch("/api/books")
      .then((r) => r.json())
      .then((data: RawApiBook[]) => setRawBooks(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const archivedBooks = useMemo(() => {
    return rawBooks
      .map((raw) => {
        const id = raw.bookUrl;
        const ov = overrides[id] || {};
        if (ov.status !== "ARCHIVED") return null;
        return {
          id,
          title: ov.title ?? parseTitle(raw.name),
          subject: ov.subject ?? guessSubject(raw.name),
          stage: raw.category?.stage ?? "—",
          grade: raw.category?.grade ?? "—",
          semester: raw.category?.term ?? "—",
          fileUrl: raw.bookUrl,
          status: "ARCHIVED" as const,
        };
      })
      .filter(Boolean) as ManagedBook[];
  }, [rawBooks, overrides]);

  const sorted = useMemo(() => {
    return [...archivedBooks].sort((a, b) => {
      const ga = getGradeSortOrder(a.grade);
      const gb = getGradeSortOrder(b.grade);
      if (ga !== gb) return ga - gb;
      return a.title.localeCompare(b.title, "ar");
    });
  }, [archivedBooks]);

  const handleRestore = useCallback((bookId: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      if (next[bookId]) {
        delete next[bookId].status;
        if (Object.keys(next[bookId]).length === 0) delete next[bookId];
      }
      saveOverrides(next);
      return next;
    });
    setSuccessMsg("تمت استعادة الكتاب بنجاح.");
    setTimeout(() => setSuccessMsg(""), 3000);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-7 w-7 animate-spin rounded-full border-4 border-zinc-200 border-t-accennt" />
        <span className="mr-3 text-sm text-zinc-600">جاري تحميل الأرشيف...</span>
      </div>
    );
  }

  return (
    <>
      {successMsg && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-800 shadow-lg">
          {successMsg}
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-bold text-zinc-900">لا توجد كتب مؤرشفة</h2>
          <p className="mt-2 text-sm text-zinc-600">لا توجد كتب في الأرشيف حالياً.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b bg-zinc-50 text-right text-sm text-zinc-700">
                  <th className="px-4 py-3 font-semibold">العنوان</th>
                  <th className="px-4 py-3 font-semibold">المادة</th>
                  <th className="px-4 py-3 font-semibold">المرحلة</th>
                  <th className="px-4 py-3 font-semibold">الصف</th>
                  <th className="px-4 py-3 font-semibold">الفصل</th>
                  <th className="px-4 py-3 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((book) => (
                  <tr
                    key={book.id}
                    className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none hover:bg-zinc-50/70"
                  >
                    <td className="px-4 py-3 font-semibold text-zinc-900 max-w-[220px]">
                      <span className="line-clamp-2" title={book.title}>{book.title}</span>
                    </td>
                    <td className="px-4 py-3">{book.subject}</td>
                    <td className="px-4 py-3">{book.stage}</td>
                    <td className="px-4 py-3">{book.grade}</td>
                    <td className="px-4 py-3">{book.semester}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleRestore(book.id)}
                        className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        استعادة
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="border-t border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
            إجمالي الكتب المؤرشفة: <span className="font-semibold text-zinc-800">{sorted.length}</span>
          </footer>
        </div>
      )}
    </>
  );
}
