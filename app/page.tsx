import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpenText,
  BrainCircuit,
  Files,
  FileText,
  FolderKanban,
  Gamepad2,
  GraduationCap,
  LayoutGrid,
  LibraryBig,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { FaTelegram } from "react-icons/fa6";

import Stats from "@/components/big/Stats";
import { getOptionalSession } from "@/lib/auth-guards";
import {
  buildPublishedArticleHref,
  extractArticlePreview,
} from "@/lib/articles";
import { getHomepageFeaturedContent, getHomepageMetrics } from "@/lib/home";
import { getDashboardEntryLabel, isAdmin, isTeacher } from "@/lib/permissions";
import logo1 from "@/public/logo1.png";
import logo2 from "@/public/logo2.png";
import { LatestBooks } from "@/components/LatestBooks";

export const dynamic = "force-dynamic";

const AUDIENCE_PATHS = [
  {
    title: "مسار المعلم",
    description:
      "مسار مخصص للمعلم لإدارة الفصول والاختبارات وتتبع أداء الطلاب بسهولة كل أدواتك التعليمية في مكان واحد لتنظيم العملية التعليمية بكفاءة",
    href: "/auth/register",
    cta: "أنشئ الآن حساب معلم",
    icon: GraduationCap,
    accent: "from-amber-100 via-orange-50 to-white",
    points: ["تحضير أسرع", "محتوى تطبيقي", "دعم للتقويم والمتابعة"],
  },
  {
    title: "مسار الطالب",
    description:
      "وصول واضح للكتب والاختبارات والمراجعة في تجربة سهلة تساعد على التعلم والمتابعة.",
    href: "/auth/register",
    cta: "أنشئ الآن حساب طالب",
    icon: Rocket,
    accent: "from-sky-100 via-cyan-50 to-white",
    points: ["مراجعة منظمة", "اختبارات تفاعلية", "خطوات أوضح للتقدم"],
  },
];

const CONTENT_CARDS = [
  {
    title: "الكتب الدراسية",
    description: "محتوى منظم حسب المرحلة والمادة للوصول السريع.",
    href: "/books",
    icon: BookOpenText,
    tone: "from-amber-100 to-orange-50",
  },
  {
    title: "أوراق العمل",
    description: "أوراق PDF منظمة حسب الصف والفصل والمادة مع قارئ مباشر.",
    href: "/papers",
    icon: Files,
    tone: "from-sky-100 to-blue-50",
  },
  {
    title: "المقالات التعليمية",
    description: "أفكار تربوية وممارسات مفيدة للمعلم والطالب بلغة واضحة.",
    href: "/articles",
    icon: FileText,
    tone: "from-slate-100 to-white",
  },
  {
    title: "الاختبارات التفاعلية",
    description: "اختبر الفهم، تابع النتيجة فوراً، وادعم المراجعة بخطوة عملية.",
    href: "/quiz",
    icon: BrainCircuit,
    tone: "from-sky-100 to-cyan-50",
  },
  {
    title: "الألعاب التعليمية",
    description:
      "أنشطة تفاعلية تضيف جانباً ممتعاً للتعلم وتدعم تثبيت المفاهيم تدريجياً.",
    href: "/games",
    icon: Gamepad2,
    tone: "from-emerald-100 to-teal-50",
  },
  {
    title: "الفصول الدراسية",
    description: "انضم إلى فصولك وتواصل مع معلمك وتابع الحصص والواجبات.",
    href: "/classes",
    icon: Users,
    tone: "from-indigo-100 to-violet-50",
  },
];

// const NEEDS = [
//   {
//     title: "التحضير اليومي",
//     description: "ابدأ من الكتب والمقالات للوصول إلى المادة بسرعة.",
//     href: "/books",
//   },
//   {
//     title: "المراجعة والقياس",
//     description: "اختبارات تفاعلية تدعم التحقق من الفهم والمتابعة.",
//     href: "/quiz",
//   },
//   {
//     title: "التطوير المهني",
//     description: "مقالات وأفكار تربوية تدعم المعلم في الممارسة الصفية.",
//     href: "/articles",
//   },
//   {
//     title: "التعلم التفاعلي",
//     description: "قسم الألعاب يضيف تجربة أخف وأكثر جذباً للطلاب.",
//     href: "/games",
//   },
// ];

const PLATFORM_VALUE = [
  {
    title: "تنظيم أوضح للمحتوى",
    description:
      "تقسيم يساعد المعلم والطالب على الوصول للمطلوب دون تشتيت أو كثرة قوائم.",
    icon: LayoutGrid,
  },
  {
    title: "محتوى يخدم الاستخدام الحقيقي",
    description:
      "موارد مناسبة للتحضير، المراجعة، التقييم، والمتابعة في سياق تعليمي عملي.",
    icon: FolderKanban,
  },
  {
    title: "تجربة عربية حديثة",
    description:
      "واجهة RTL أسهل في القراءة والحركة مع تركيز على الوضوح والبساطة.",
    icon: LibraryBig,
  },
  {
    title: "ثقة واستمرارية",
    description:
      "منصة تجمع الموارد في مكان واحد مع متابعة للنشاط وروابط تعليمية موثوقة.",
    icon: ShieldCheck,
  },
];

const TRUST_ITEMS = [
  "محتوى منظم وسهل الوصول",
  "تجربة مناسبة للمعلم والطالب",
  "اختبارات تفاعلية ومتابعة مباشرة",
  "روابط تعليمية موثوقة ومستمرة",
];

function formatTime(seconds: number | null): string {
  if (!seconds) return "بدون مؤقت";
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
  }).format(value);
}

export default async function Page() {
  const session = await getOptionalSession();
  const [featuredContent, metrics] = await Promise.all([
    getHomepageFeaturedContent(3, session?.user),
    getHomepageMetrics(),
  ]);
  const isAuthenticated = Boolean(session?.user);
  const dashboardHref = !isAuthenticated
    ? "/dashboard"
    : isAdmin(session?.user?.role)
      ? "/dashboard"
      : isTeacher(session?.user?.role)
        ? "/dashboard/teacher"
        : "/dashboard/student";
  const dashboardLabel = getDashboardEntryLabel(session?.user?.role);

  return (
    <main className="w-full !p-0">
      <section className="w-full px-6 pb-8 pt-8 md:px-3 md:pb-6 md:pt-4">
        <section className="relative mx-auto w-full max-w-7xl overflow-hidden rounded-[36px] border border-zinc-200/70 bg-[radial-gradient(circle_at_top_right,_rgba(251,191,36,0.18),_transparent_28%),radial-gradient(circle_at_bottom_left,_rgba(56,189,248,0.18),_transparent_30%),linear-gradient(135deg,_rgba(255,251,235,0.95),_rgba(255,255,255,0.96)_42%,_rgba(240,249,255,0.96))] px-8 py-10 shadow-[0_28px_90px_-48px_rgba(15,23,42,0.45)] md:rounded-2xl md:px-4 md:py-6">
          <div className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
          <div className="pointer-events-none absolute -right-20 top-8 h-52 w-52 rounded-full bg-orange-200/30 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 bottom-0 h-56 w-56 rounded-full bg-sky-200/30 blur-3xl" />

          <div className="relative grid grid-cols-[1.15fr_0.85fr] items-center gap-8 md:grid-cols-1 md:gap-6">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-3 py-1 text-xs font-extrabold text-orange-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  منصة تعليمية أكثر وضوحاً وجاذبية
                </span>
                <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-bold text-white">
                  للمعلم والطالب
                </span>
              </div>

              <div className="space-y-3">
                <h1 className="max-w-4xl text-5xl font-black leading-[1.25] text-zinc-950 md:text-3xl md:leading-[1.45]">
                  أفضل مكتبة تعليمية عربية شاملة
                </h1>

                <p className="max-w-3xl text-lg leading-8 text-zinc-700 md:text-sm md:leading-7">
                  اكتشف الكتب الدراسية والمقالات التعليمية والاختبارات التفاعلية
                  وأوراق العمل ضمن تجربة واحدة منظمة، سريعة، ومناسبة للاستخدام
                  اليومي داخل الصف وخارجه.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!isAuthenticated ? (
                  <Link
                    href="#paths"
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
                  >
                    ابدأ جولتك في المنصة
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                ) : null}
                <Link
                  href={dashboardHref}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white/90 px-5 py-3 text-sm font-extrabold text-zinc-700 transition-colors hover:bg-white"
                >
                  الدخول إلى {dashboardLabel}
                </Link>
              </div>
            </div>

            
          </div>
        </section>
      </section>

      {!isAuthenticated ? (
        <section id="paths" className="w-full px-6 pb-8 md:px-3 md:pb-6">
          <div className="mx-auto w-full max-w-7xl rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-sm md:rounded-2xl md:p-4">
            <div className="flex items-end justify-between gap-3 md:flex-col md:items-start">
              <div>
                <h2 className="text-3xl font-black text-zinc-950 md:text-2xl">
                  اختر المسار الأنسب لك
                </h2>
                <p className="mt-1 text-sm text-zinc-600 md:text-xs">
                  بداية موجهة بحسب طبيعة الاستخدام اليومي للمعلم والطالب.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-1">
              {AUDIENCE_PATHS.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.title}
                    className={`rounded-[28px] border border-zinc-200/80 bg-gradient-to-br ${item.accent} p-5 shadow-sm md:rounded-2xl`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-2xl font-black text-zinc-950 md:text-xl">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-zinc-700 md:text-xs md:leading-6">
                          {item.description}
                        </p>
                      </div>
                      <span className="rounded-2xl bg-white/80 p-3 text-zinc-800 shadow-sm">
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.points.map((point) => (
                        <span
                          key={point}
                          className="rounded-full border border-white/80 bg-white/70 px-3 py-1.5 text-xs font-bold text-zinc-700"
                        >
                          {point}
                        </span>
                      ))}
                    </div>

                    <Link
                      href={item.href}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
                    >
                      {item.cta}
                      <ArrowLeft className="h-4 w-4" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className="w-full px-6 pb-8 md:px-3 md:pb-6">
        <div className="mx-auto w-full max-w-7xl rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex items-end justify-between gap-3 md:flex-col md:items-start">
            <div>
              <h2 className="text-3xl font-black text-zinc-950 md:text-2xl">
                اكتشف المحتوى حسب النوع
              </h2>
              <p className="mt-1 text-sm text-zinc-600 md:text-xs">
                أقسام أساسية مصممة لتجعل الوصول أسرع وأكثر مهنية.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-3 md:grid-cols-1">
            {CONTENT_CARDS.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className={`group rounded-2xl border border-zinc-200/80 bg-gradient-to-br ${item.tone} p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-md`}
                >
                  <span className="inline-flex rounded-xl bg-white/85 p-2.5 text-zinc-800 shadow-sm">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-black text-zinc-950">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-zinc-700 md:text-xs md:leading-6">
                    {item.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-zinc-800">
                    اذهب إلى القسم
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="w-full px-6 pb-8 md:px-3 md:pb-6">
        <div className="mx-auto w-full max-w-7xl rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex items-end justify-between gap-3 md:flex-col md:items-start">
            <div>
              <h2 className="text-3xl font-black text-zinc-950 md:text-2xl">
                محتوى مميز من المنصة
              </h2>
              <p className="mt-1 text-sm text-zinc-600 md:text-xs">
                أحدث ما يمكن للمعلم والطالب البدء به الآن من الكتب والمقالات
                والاختبارات.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 ">
            <LatestBooks />

            <section className="rounded-[28px] border border-zinc-200/80 bg-gradient-to-br from-slate-50 via-white to-zinc-50 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-bold text-zinc-700">
                    مقالات جديدة
                  </span>
                  <h3 className="mt-3 text-2xl font-black text-zinc-950 md:text-xl">
                    أحدث المقالات التعليمية
                  </h3>
                </div>
                <span className="rounded-2xl bg-white p-3 text-zinc-800 shadow-sm">
                  <FileText className="h-5 w-5" />
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 md:grid-cols-1">
                {featuredContent.articles.map((article) => (
                  <article
                    key={article.id}
                    className="flex h-full flex-col rounded-2xl border border-white/90 bg-white/90 p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="text-base font-extrabold text-zinc-950">
                        {article.title}
                      </h4>
                      <span className="text-[11px] font-bold text-zinc-500">
                        {formatDate(article.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-zinc-600">
                      {extractArticlePreview(article.content, 120)}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                      <span className="text-xs font-bold text-zinc-500">
                        {article.tags || "بدون كلمات دلالية"}
                      </span>
                      <Link
                        href={buildPublishedArticleHref(article.slug)}
                        className="inline-flex items-center gap-2 text-xs font-extrabold text-zinc-800 transition-colors hover:text-zinc-950"
                      >
                        قراءة المقال
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}

                {!featuredContent.articles.length ? (
                  <p className="rounded-2xl border border-dashed border-zinc-200 bg-white/70 p-4 text-sm text-zinc-600">
                    لا توجد مقالات منشورة لعرضها حالياً.
                  </p>
                ) : null}
              </div>
            </section>

            {isAuthenticated ? (
              <section className="rounded-[28px] border border-zinc-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-bold text-sky-700">
                      اختبارات مميزة
                    </span>
                    <h3 className="mt-3 text-2xl font-black text-zinc-950 md:text-xl">
                      أحدث الاختبارات التفاعلية
                    </h3>
                  </div>
                  <span className="rounded-2xl bg-white p-3 text-zinc-800 shadow-sm">
                    <BrainCircuit className="h-5 w-5" />
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 md:grid-cols-1">
                  {featuredContent.quizzes.map((quiz) => (
                    <article
                      key={quiz.id}
                      className="flex h-full flex-col rounded-2xl border border-white/90 bg-white/90 p-4 shadow-sm"
                    >
                      <h4 className="text-base font-extrabold text-zinc-950">
                        {quiz.title}
                      </h4>
                      <p className="mt-2 text-xs leading-6 text-zinc-600">
                        {quiz.description ||
                          "اختبار تفاعلي جاهز للبدء مع تجربة مراجعة وقياس أوضح."}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-zinc-600">
                        <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1">
                          الأسئلة: {quiz.questionsCount}
                        </span>
                        <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1">
                          المؤقت: {formatTime(quiz.timeLimitSec)}
                        </span>
                        <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1">
                          المحاولات: {quiz.attemptsCount}
                        </span>
                      </div>
                      <div className="mt-auto flex items-center gap-2 pt-4">
                        <Link
                          href={`/quiz/${quiz.id}`}
                          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-extrabold text-white transition-colors hover:bg-zinc-800"
                        >
                          بدء الاختبار
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/quiz/${quiz.id}/top`}
                          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-extrabold text-zinc-700 transition-colors hover:bg-zinc-50"
                        >
                          لوحة الصدارة
                        </Link>
                      </div>
                    </article>
                  ))}

                  {!featuredContent.quizzes.length ? (
                    <p className="rounded-2xl border border-dashed border-zinc-200 bg-white/70 p-4 text-sm text-zinc-600">
                      لا توجد اختبارات منشورة لعرضها حالياً.
                    </p>
                  ) : null}
                </div>
              </section>
            ) : (
              <section className="flex flex-col items-center justify-center rounded-[28px] border border-zinc-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-10 text-center shadow-sm">
                <BrainCircuit className="mb-4 h-12 w-12 text-sky-400" />
                <h3 className="text-2xl font-black text-zinc-950">
                  الاختبارات التفاعلية
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600">
                  قم بتسجيل الدخول لعرض الاختبارات المخصصة لك، متابعة النتيجة فوراً، والبدء بالمراجعة بشكل عملي.
                </p>
                <Link
                  href="/auth/login"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
                >
                  تسجيل الدخول لعرض الاختبارات
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </section>
            )}
          </div>
        </div>
      </section>

      <section className="w-full px-6 pb-12 md:px-3 md:pb-8">
        <section className="mx-auto w-full max-w-7xl overflow-hidden rounded-[32px] border border-zinc-200/70 bg-[linear-gradient(135deg,_rgba(255,251,235,0.92),_rgba(255,255,255,0.98)_45%,_rgba(240,249,255,0.96))] p-7 shadow-sm md:rounded-2xl md:p-4">
          <div className="flex items-start justify-between gap-4 md:flex-col md:items-start">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-black text-zinc-950 md:text-2xl">
                تواصل معنا وتابع التحديثات التعليمية
              </h2>
              <p className="mt-2 text-sm leading-7 text-zinc-700 md:text-xs md:leading-6">
                قنوات وروابط تعليمية موثوقة تكمل تجربة المنصة وتدعم الوصول إلى
                محتوى جديد ومفيد للمعلم والطالب.
              </p>
            </div>

            <Link
              href="https://t.me/sabir51120302030"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-zinc-800"
            >
              تابعنا عبر تيليجرام
              <FaTelegram className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-[1.1fr_1.1fr_0.8fr] gap-3 md:grid-cols-1">
            <div className="rounded-3xl border border-zinc-200 bg-white/75 p-5">
              <p className="text-sm font-black text-zinc-950">مناسب لمن؟</p>
              <div className="mt-4 space-y-2 text-sm font-semibold text-zinc-700 md:text-xs">
                <p>المعلم الباحث عن التحضير والمحتوى المساند</p>
                <p>الطالب الذي يحتاج مراجعة أوضح وتقييم أسرع</p>
                <p>كل من يريد تجربة عربية تعليمية أكثر ترتيباً</p>
              </div>
            </div>
            <Link
              href="https://sabir5-1-1.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[180px] items-center justify-center rounded-3xl border border-zinc-200 bg-white/80 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white"
            >
              <Image
                src={logo1}
                width={190}
                height={96}
                alt="مكتبة المعلمين"
                className="h-auto"
              />
            </Link>

            <Link
              href="https://sabir511.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[180px] items-center justify-center rounded-3xl border border-zinc-200 bg-white/80 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white"
            >
              <Image
                src={logo2}
                width={190}
                height={96}
                alt="العلوم والتقنية للجميع"
                className="h-auto"
              />
            </Link>
          </div>
        </section>
      </section>
    </main>
  );
}
