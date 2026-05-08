"use client";

import { useEffect, useMemo, useState } from "react";

type PdfReaderClientProps = {
  fileUrl: string;
  downloadUrl: string;
  title: string;
  paperId: number;
};

function clampZoom(value: number): number {
  return Math.max(50, Math.min(200, value));
}

export default function PdfReaderClient({
  fileUrl,
  downloadUrl,
  title,
  paperId,
}: PdfReaderClientProps) {
  const storageKey = `paper-reader-zoom:${paperId}`;
  const [zoom, setZoom] = useState(100);
  const [isFrameLoaded, setIsFrameLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const savedZoom = Number(window.localStorage.getItem(storageKey));
    if (Number.isFinite(savedZoom)) {
      setZoom(clampZoom(savedZoom));
    }
  }, [storageKey]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(storageKey, String(zoom));
  }, [storageKey, zoom]);

  const viewerUrl = useMemo(() => {
    return `${fileUrl}#toolbar=1&navpanes=0&scrollbar=1&view=FitH&zoom=${zoom}&pagemode=none`;
  }, [fileUrl, zoom]);

  useEffect(() => {
    setIsFrameLoaded(false);
  }, [viewerUrl]);

  return (
    <div className="space-y-3 p-3 md:p-2">
      <div className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-zinc-500">عارض أوراق العمل</p>
            <p className="mt-1 text-sm font-semibold text-zinc-800">
              قراءة مباشرة داخل الصفحة مع أدوات سريعة للفتح والتنزيل.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
            >
              فتح في تبويب جديد
            </a>
            <a
              href={downloadUrl}
              download
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-zinc-800"
            >
              تنزيل PDF
            </a>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((current) => clampZoom(current - 10))}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
          >
            تصغير
          </button>
          <div className="rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-bold text-zinc-700">
            {zoom}%
          </div>
          <button
            type="button"
            onClick={() => setZoom((current) => clampZoom(current + 10))}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
          >
            تكبير
          </button>
        </div>
      </div>

      <div className="relative min-h-[68vh] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 md:min-h-[58vh]">
        {!isFrameLoaded ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[linear-gradient(180deg,rgba(244,244,245,0.96),rgba(255,255,255,0.88))] px-6 text-center">
            <div className="h-10 w-10 animate-pulse rounded-full bg-zinc-200" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-zinc-800">
                جاري تجهيز الورقة
              </p>
              <p className="text-xs text-zinc-500">
                إذا تأخر التحميل يمكنك فتح الملف في تبويب جديد أو تنزيله مباشرة.
              </p>
            </div>
          </div>
        ) : null}

        <iframe
          key={viewerUrl}
          src={viewerUrl}
          title={`قارئ PDF - ${title}`}
          onLoad={() => setIsFrameLoaded(true)}
          className="h-[78vh] w-full border-0 md:h-[66vh]"
        />
      </div>
    </div>
  );
}
