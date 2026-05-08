"use client";

import { motion } from "framer-motion";
import { Sparkles, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface HeroContentProps {
  isAuthenticated: boolean;
  dashboardHref: string;
  dashboardLabel: string;
}

export function HeroContent({
  isAuthenticated,
  dashboardHref,
  dashboardLabel,
}: HeroContentProps) {
  const titleText = "منصة متخصصة في ملفات المعلمين والاختبارات والتحاضير";
  
  const container = {
    hidden: { opacity: 0 },
    visible: (i = 1) => ({
      opacity: 1,
      transition: { staggerChildren: 0.05, delayChildren: 0.1 * i },
    }),
  };

  const child = {
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        damping: 12,
        stiffness: 100,
      },
    },
    hidden: {
      opacity: 0,
      y: 20,
      transition: {
        type: "spring",
        damping: 12,
        stiffness: 100,
      },
    },
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-6 text-center mx-auto max-w-5xl">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="flex flex-wrap items-center justify-center gap-2"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-3 py-1 text-xs font-extrabold text-orange-700 shadow-sm">
          <Sparkles className="h-3.5 w-3.5 animate-pulse" />
          منصة تعليمية ذكية ومتكاملة
        </span>
        <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-bold text-white shadow-md">
          للمعلم والطالب
        </span>
      </motion.div>

      <div className="space-y-4">
        <motion.h1 
          variants={container}
          initial="hidden"
          animate="visible"
          className="max-w-4xl text-5xl font-black leading-[1.3] text-zinc-950 md:text-3xl md:leading-[1.4]"
        >
          {titleText.split(" ").map((word, index) => (
            <motion.span
              variants={child}
              key={index}
              className="inline-block mr-2"
            >
              {word}
            </motion.span>
          ))}
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="mx-auto max-w-3xl text-xl leading-9 text-zinc-600 font-medium md:text-base md:leading-8"
        >
          مكتبة رقمية متكاملة تقدم أحدث الملفات التعليمية لجميع المراحل الدراسية وفق مناهج وزارة التعليم. منصة مصممة خصيصاً لتيسير عمل المعلمين، وتوفير بيئة تفاعلية داعمة لنجاح الطلاب والطالبات.
        </motion.p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        className="flex flex-wrap items-center justify-center gap-4 pt-4"
      >
        {!isAuthenticated ? (
          <Link
            href="#paths"
            className="group inline-flex items-center gap-3 rounded-2xl bg-zinc-900 px-7 py-4 text-base font-extrabold text-white transition-all hover:bg-zinc-800 hover:shadow-lg hover:-translate-y-0.5"
          >
            ابدأ جولتك في المنصة
            <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
          </Link>
        ) : null}
        <Link
          href={dashboardHref}
          className="inline-flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white/90 px-7 py-4 text-base font-extrabold text-zinc-800 transition-all hover:bg-white hover:shadow-md hover:-translate-y-0.5"
        >
          {dashboardLabel}
        </Link>
      </motion.div>
    </div>
  );
}
