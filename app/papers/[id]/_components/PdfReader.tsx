"use client";

import dynamic from "next/dynamic";

type PdfReaderProps = {
  fileUrl: string;
  downloadUrl: string;
  title: string;
  paperId: number;
};

const PdfReaderClient = dynamic(() => import("./PdfReaderClient"), {
  ssr: false,
  loading: () => (
    <div className="space-y-3 p-3 md:p-2">
      <div className="min-h-[68vh] rounded-2xl border border-zinc-200 bg-zinc-100 p-3 md:min-h-[58vh]">
        <p className="py-8 text-center text-sm font-semibold text-zinc-600">
          جاري تحميل القارئ...
        </p>
      </div>
    </div>
  ),
});

export default function PdfReader(props: PdfReaderProps) {
  return <PdfReaderClient {...props} />;
}
