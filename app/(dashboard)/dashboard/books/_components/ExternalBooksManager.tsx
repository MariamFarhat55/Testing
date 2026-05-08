"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { getGradeSortOrder } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RawApiBook {
  name: string;
  bookUrl: string;
  category?: {
    stage?: string;
    grade?: string;
    term?: string;
  };
}

export interface ManagedBook {
  id: string; // bookUrl used as stable ID
  title: string;
  subject: string;
  stage: string;
  grade: string;
  semester: string;
  fileUrl: string;
  status: "PUBLISHED" | "DRAFT" | "ARCHIVED";
  views: number;
  downloads: number;
  isLocal?: boolean;
}

type BookOverride = Partial<Pick<ManagedBook, "title" | "subject" | "status">>;

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

function rawToManaged(raw: RawApiBook, overrides: Record<string, BookOverride>): ManagedBook | null {
  const id = raw.bookUrl;
  const ov = overrides[id] || {};
  return {
    id,
    title: ov.title ?? parseTitle(raw.name),
    subject: ov.subject ?? guessSubject(raw.name),
    stage: raw.category?.stage ?? "—",
    grade: raw.category?.grade ?? "—",
    semester: raw.category?.term ?? "—",
    fileUrl: raw.bookUrl,
    status: ov.status ?? "PUBLISHED",
    views: 0,
    downloads: 0,
  };
}

// ─── Grade sort ───────────────────────────────────────────────────────────────

function sortByGrade(books: ManagedBook[]): ManagedBook[] {
  return [...books].sort((a, b) => {
    const ga = getGradeSortOrder(a.grade);
    const gb = getGradeSortOrder(b.grade);
    if (ga !== gb) return ga - gb;
    return a.title.localeCompare(b.title, "ar");
  });
}

// ─── Status style/label ───────────────────────────────────────────────────────

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "مسودة",
  PUBLISHED: "منشور",
  ARCHIVED: "مؤرشف",
};

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
  PUBLISHED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  ARCHIVED: "bg-zinc-100 text-zinc-700 border-zinc-200",
};

// ─── EditModal ────────────────────────────────────────────────────────────────

function EditModal({
  book,
  onSave,
  onClose,
}: {
  book: ManagedBook;
  onSave: (id: string, data: BookOverride) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(book.title);
  const [subject, setSubject] = useState(book.subject);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-lg font-bold text-zinc-900">تعديل بيانات الكتاب</h2>

        <div className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-zinc-700">عنوان الكتاب</label>
            <input
              className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-zinc-700">المادة</label>
            <input
              className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <p className="text-xs text-zinc-500">
            المرحلة والصف والفصل تأتي من مصدر الكتب ولا يمكن تعديلها.
          </p>
        </div>

        <div className="mt-6 flex justify-start gap-2">
          <button
            onClick={() => onSave(book.id, { title: title.trim(), subject: subject.trim() })}
            className="rounded-lg bg-accennt px-4 py-2 text-sm font-semibold text-white hover:bg-accennt/90"
          >
            حفظ
          </button>
          <button
            onClick={onClose}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── ArchiveConfirmModal ──────────────────────────────────────────────────────

function ArchiveConfirmModal({
  title,
  onConfirm,
  onClose,
}: {
  title: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
        <h2 className="mb-2 text-lg font-bold text-zinc-900">تأكيد الأرشفة</h2>
        <p className="text-sm text-zinc-600">
          هل أنت متأكد أنك تريد أرشفة الكتاب:{" "}
          <span className="font-semibold text-zinc-900">{title}</span>؟
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          سيتم نقله إلى أرشيف الكتب. يمكنك استعادته في أي وقت من صفحة الأرشيف.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            onClick={onConfirm}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            نعم، أرشفة
          </button>
          <button
            onClick={onClose}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MetricTile ───────────────────────────────────────────────────────────────

function MetricTile({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "published" | "draft" | "downloads" | "views";
}) {
  const toneClass =
    tone === "published"
      ? "text-emerald-700"
      : tone === "draft"
        ? "text-amber-700"
        : tone === "downloads"
          ? "text-blue-700"
          : tone === "views"
            ? "text-violet-700"
            : "text-zinc-900";

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-3">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className={`mt-2 text-2xl font-extrabold ${toneClass}`}>{value}</p>
    </article>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
import DeleteBookDialog from "./DeleteBookDialog";
import { toggleBookStatusAction, deleteBookAction } from "../actions";

export default function ExternalBooksManager({ canManage, isAdmin = false, localBooks = [] }: { canManage: boolean; isAdmin?: boolean; localBooks?: ManagedBook[] }) {
  const [rawBooks, setRawBooks] = useState<RawApiBook[]>([]);
  const [fetchStatus, setFetchStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [fetchError, setFetchError] = useState("");

  const [overrides, setOverrides] = useState<Record<string, BookOverride>>({});
  const [archiveSuccess, setArchiveSuccess] = useState("");

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editingBook, setEditingBook] = useState<ManagedBook | null>(null);
  const [archivingBook, setArchivingBook] = useState<ManagedBook | null>(null);

  // Load persisted state from localStorage (client only)
  useEffect(() => {
    setOverrides(loadOverrides());
  }, []);

  // Fetch books from external API (via our proxy route)
  useEffect(() => {
    setFetchStatus("loading");
    fetch("/api/books")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: RawApiBook[]) => {
        setRawBooks(Array.isArray(data) ? data : []);
        setFetchStatus("done");
      })
      .catch((err) => {
        setFetchError(err.message || "فشل تحميل الكتب");
        setFetchStatus("error");
      });
  }, []);

  // Build managed books (with overrides applied)
  const allBooks = useMemo<ManagedBook[]>(() => {
    const external = rawBooks
      .map((r) => rawToManaged(r, overrides))
      .filter(Boolean) as ManagedBook[];
    const combined = [...(localBooks || []), ...external];
    return sortByGrade(combined);
  }, [rawBooks, overrides, localBooks]);

  // Filter out archived books from the main display
  const activeBooks = useMemo(() => {
    return allBooks.filter((b) => b.status !== "ARCHIVED");
  }, [allBooks]);

  // Search / filter (from active books only, not archived)
  const filtered = useMemo(() => {
    if (!query.trim()) return activeBooks;
    const q = query.trim().toLowerCase();
    return activeBooks.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.subject.toLowerCase().includes(q) ||
        b.stage.toLowerCase().includes(q) ||
        b.grade.toLowerCase().includes(q)
    );
  }, [activeBooks, query]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Metrics
  const archivedCount = useMemo(() => allBooks.filter((b) => b.status === "ARCHIVED").length, [allBooks]);
  const metrics = useMemo(() => {
    return {
      total: activeBooks.length,
      published: activeBooks.filter((b) => b.status === "PUBLISHED").length,
      draft: activeBooks.filter((b) => b.status === "DRAFT").length,
      archived: archivedCount,
      downloads: 0,
      views: 0,
    };
  }, [activeBooks, archivedCount]);

  // ── Actions ─────────────────────────────────────────────────────────────────

  const applyOverride = useCallback((id: string, data: BookOverride) => {
    setOverrides((prev) => {
      const next = { ...prev, [id]: { ...(prev[id] || {}), ...data } };
      saveOverrides(next);
      return next;
    });
  }, []);

  const handleStatusToggle = useCallback(
    (book: ManagedBook) => {
      const next = book.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
      applyOverride(book.id, { status: next });
    },
    [applyOverride]
  );

  const handleSaveEdit = useCallback(
    (id: string, data: BookOverride) => {
      applyOverride(id, data);
      setEditingBook(null);
    },
    [applyOverride]
  );

  const handleArchiveClick = useCallback((book: ManagedBook) => {
    setArchivingBook(book);
  }, []);

  const confirmArchive = useCallback(() => {
    if (!archivingBook) return;
    applyOverride(archivingBook.id, { status: "ARCHIVED" });
    setArchivingBook(null);
    setArchiveSuccess("تمت أرشفة الكتاب بنجاح.");
    setTimeout(() => setArchiveSuccess(""), 3000);
  }, [archivingBook, applyOverride]);

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="w-full space-y-5" dir="rtl">
      {/* Modals */}
      {editingBook && (
        <EditModal book={editingBook} onSave={handleSaveEdit} onClose={() => setEditingBook(null)} />
      )}
      {archivingBook && (
        <ArchiveConfirmModal
          title={archivingBook.title}
          onConfirm={confirmArchive}
          onClose={() => setArchivingBook(null)}
        />
      )}

      {/* Success toast */}
      {archiveSuccess && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-800 shadow-lg">
          {archiveSuccess}
        </div>
      )}

      {/* Header */}
      <header className="rounded-2xl border border-zinc-200 bg-gradient-to-l from-zinc-50 to-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">إدارة الكتب</h1>
            <p className="mt-1 text-sm text-zinc-600">بحث، تعديل، نشر وإدارة المحتوى من شاشة واحدة.</p>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/books/new"
                className="rounded-lg bg-accennt px-4 py-2 text-sm font-semibold text-white hover:bg-accennt/90"
              >
                إضافة كتاب
              </Link>
              {isAdmin && (
                <>
                  <Link
                    href="/dashboard/books/options"
                    className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    إدارة الصفوف
                  </Link>
                  <Link
                    href="/dashboard/books/archive"
                    className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    أرشيف الكتب {archivedCount > 0 && `(${archivedCount})`}
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        {/* Metrics */}
        <div className="mt-4 grid grid-cols-5 gap-3 md:grid-cols-2 sm:grid-cols-1">
          <MetricTile label="الإجمالي" value={metrics.total} />
          <MetricTile label="المنشور" value={metrics.published} tone="published" />
          <MetricTile label="المسودات" value={metrics.draft} tone="draft" />
          <MetricTile label="المؤرشف" value={metrics.archived} />
          <MetricTile label="الكتب المعروضة" value={filtered.length} tone="views" />
        </div>
      </header>

      {/* Search bar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث باسم الكتاب أو المادة أو المرحلة أو الصف"
            className="h-11 flex-1 rounded-lg border border-zinc-300 px-4 text-sm"
          />
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
          >
            <option value={10}>10 / صفحة</option>
            <option value={20}>20 / صفحة</option>
            <option value={50}>50 / صفحة</option>
          </select>
          <button
            onClick={() => {
              setQuery("");
              setPage(1);
            }}
            className="h-11 rounded-lg border border-zinc-300 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            مسح الفلاتر
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {fetchStatus === "loading" && (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-accennt" />
            <span className="mr-3 text-sm text-zinc-600">جاري تحميل الكتب...</span>
          </div>
        )}

        {fetchStatus === "error" && (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-red-600">{fetchError}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-100"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {fetchStatus === "done" && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="border-b bg-zinc-50 text-right text-sm text-zinc-700">
                    <th className="px-4 py-3 font-semibold">العنوان</th>
                    <th className="px-4 py-3 font-semibold">المادة</th>
                    <th className="px-4 py-3 font-semibold">المرحلة</th>
                    <th className="px-4 py-3 font-semibold">الصف</th>
                    <th className="px-4 py-3 font-semibold">الفصل</th>
                    <th className="px-4 py-3 font-semibold">الحالة</th>
                    <th className="px-4 py-3 font-semibold">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((book) => (
                    <tr
                      key={book.id}
                      className="border-b border-zinc-100 text-sm text-zinc-700 last:border-none hover:bg-zinc-50/70"
                    >
                      <td className="px-4 py-3 font-semibold text-zinc-900 max-w-[220px]">
                        <span className="line-clamp-2" title={book.title}>
                          {book.title}
                        </span>
                      </td>
                      <td className="px-4 py-3">{book.subject}</td>
                      <td className="px-4 py-3">{book.stage}</td>
                      <td className="px-4 py-3">{book.grade}</td>
                      <td className="px-4 py-3">{book.semester}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[book.status]}`}
                        >
                          {STATUS_LABEL[book.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {/* Open / Download */}
                          <a
                            href={book.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            فتح
                          </a>

                          {canManage && (
                            <>
                              {/* Edit */}
                              {book.isLocal ? (
                                <Link
                                  href={`/dashboard/books/${book.id}/edit`}
                                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                                >
                                  تعديل
                                </Link>
                              ) : (
                                <button
                                  onClick={() => setEditingBook(book)}
                                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                                >
                                  تعديل
                                </button>
                              )}

                              {/* Publish / Unpublish */}
                              {book.isLocal ? (
                                <form action={toggleBookStatusAction} className="inline">
                                  <input type="hidden" name="id" value={book.id} />
                                  <input type="hidden" name="status" value={book.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"} />
                                  <button
                                    type="submit"
                                    className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                  >
                                    {book.status === "PUBLISHED" ? "إخفاء" : "نشر"}
                                  </button>
                                </form>
                              ) : (
                                <button
                                  onClick={() => handleStatusToggle(book)}
                                  className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                >
                                  {book.status === "PUBLISHED" ? "إخفاء" : "نشر"}
                                </button>
                              )}

                              {/* Archive */}
                              {isAdmin && (
                                book.isLocal ? (
                                  <DeleteBookDialog
                                    bookId={Number(book.id)}
                                    bookTitle={book.title}
                                    action={deleteBookAction}
                                  />
                                ) : (
                                  <button
                                    onClick={() => handleArchiveClick(book)}
                                    className="rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                                  >
                                    أرشفة
                                  </button>
                                )
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Empty state */}
            {!paginated.length && (
              <div className="px-6 py-16 text-center">
                <h2 className="text-lg font-bold text-zinc-900">لا توجد نتائج حالياً</h2>
                <p className="mt-2 text-sm text-zinc-600">
                  {query ? "غيّر كلمات البحث لعرض النتائج." : "لم يتم تحميل أي كتب من المصدر."}
                </p>
              </div>
            )}

            {/* Footer / Pagination */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
              <p>
                إجمالي النتائج:{" "}
                <span className="font-semibold text-zinc-800">{filtered.length}</span>
              </p>

              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 font-semibold hover:bg-zinc-100 disabled:pointer-events-none disabled:opacity-50"
                  >
                    السابق
                  </button>
                  <span>
                    صفحة {page} من {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 font-semibold hover:bg-zinc-100 disabled:pointer-events-none disabled:opacity-50"
                  >
                    التالي
                  </button>
                </div>
              )}
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
