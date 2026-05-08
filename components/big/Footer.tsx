import { ExternalLink } from "lucide-react";
import Link from "next/link";
import React from "react";

const FOOTER_LINKS = [
  {
    href: "https://sabir5-1-1.com/",
    label: "مكتبة المعلمين",
  },
  {
    href: "https://sabir511.com/",
    label: "العلوم والتقنية للجميع",
  },
  {
    href: "https://mahmoud-walid1.github.io/Exam_website/",
    label: "الاختبارات المحاكية لجميع المواد",
  },
  {
    href: "https://t.me/sabir51120302030",
    label: "القناة التعليمية للمعلمين والمعلمات",
  },
];

export default function Footer() {
  return (
    <footer className="w-full px-4 pb-5 pt-6 md:px-3 md:pt-4">
      <div className="mx-auto w-full max-w-7xl rounded-2xl border border-slate-200 bg-slate-50/70 p-4 shadow-sm md:p-3">
        <div className="mb-3 flex items-center justify-between gap-2 md:flex-col md:items-start">
          <h2 className="text-base font-extrabold text-slate-900 md:text-sm">
            روابط تعليمية موثوقة
          </h2>
        </div>
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-1">
          {FOOTER_LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.label} (يفتح في نافذة جديدة)`}
                className="group flex min-h-11 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-900 md:text-xs"
              >
                <span className="truncate">{item.label}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-colors group-hover:text-blue-800" />
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-3 border-t border-slate-200 pt-3 text-center text-xs font-bold text-slate-700">
          جميع الحقوق محفوظة لمنصة مكتبة المعلمين
        </p>
      </div>
    </footer>
  );
}
