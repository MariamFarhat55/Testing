"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { getRoleLabel, isAdmin, isTeacher } from "@/lib/permissions";

type DashboardSidebarProps = {
  role: string;
  pendingTeachersCount?: number;
};

type NavIcon =
  | "home"
  | "books"
  | "papers"
  | "articles"
  | "reports"
  | "list"
  | "teacher"
  | "student"
  | "quiz"
  | "games"
  | "analytics"
  | "calendar";

type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  match: (pathname: string) => boolean;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const adminGroups: NavGroup[] = [
  {
    label: "لوحة المدير",
    items: [
      {
        href: "/dashboard",
        label: "الرئيسية",
        icon: "home",
        match: (pathname) => pathname === "/dashboard",
      },
      {
        href: "/dashboard/analytics",
        label: "التحليلات",
        icon: "analytics",
        match: (pathname) => pathname.startsWith("/dashboard/analytics"),
      },
      {
        href: "/dashboard/calendar",
        label: "التقويم",
        icon: "calendar",
        match: (pathname) => pathname.startsWith("/dashboard/calendar"),
      },
      {
        href: "/dashboard/books",
        label: "إدارة الكتب",
        icon: "books",
        match: (pathname) =>
          pathname.startsWith("/dashboard/books") &&
          !pathname.startsWith("/dashboard/books/archive") &&
          !pathname.startsWith("/dashboard/books/options"),
      },
      {
        href: "/dashboard/books/archive",
        label: "أرشيف الكتب",
        icon: "list",
        match: (pathname) => pathname.startsWith("/dashboard/books/archive"),
      },
      {
        href: "/dashboard/books/options",
        label: "إدارة الصفوف",
        icon: "list",
        match: (pathname) => pathname.startsWith("/dashboard/books/options"),
      },
      {
        href: "/dashboard/papers",
        label: "إدارة أوراق العمل",
        icon: "papers",
        match: (pathname) =>
          pathname.startsWith("/dashboard/papers") &&
          !pathname.startsWith("/dashboard/papers/archive"),
      },
      {
        href: "/dashboard/papers/archive",
        label: "أرشيف أوراق العمل",
        icon: "list",
        match: (pathname) => pathname.startsWith("/dashboard/papers/archive"),
      },
      {
        href: "/dashboard/articles",
        label: "إدارة المقالات",
        icon: "articles",
        match: (pathname) => pathname.startsWith("/dashboard/articles"),
      },
      {
        href: "/dashboard/reports",
        label: "بلاغات المقالات",
        icon: "reports",
        match: (pathname) => pathname.startsWith("/dashboard/reports"),
      },
      {
        href: "/dashboard/quizzes",
        label: "إدارة الاختبارات",
        icon: "quiz",
        match: (pathname) => pathname.startsWith("/dashboard/quizzes"),
      },
      {
        href: "/dashboard/classes",
        label: "إدارة الفصول",
        icon: "teacher",
        match: (pathname) => pathname.startsWith("/dashboard/classes"),
      },
      {
        href: "/dashboard/admin/teachers",
        label: "طلبات المعلمين",
        icon: "teacher",
        match: (pathname) => pathname.startsWith("/dashboard/admin/teachers"),
      },
      {
        href: "/dashboard/games",
        label: "إدارة الألعاب",
        icon: "games",
        match: (pathname) => pathname.startsWith("/dashboard/games"),
      },
    ],
  },
];

const teacherGroups: NavGroup[] = [
  {
    label: "لوحة المعلم",
    items: [
      {
        href: "/dashboard",
        label: "الرئيسية",
        icon: "home",
        match: (pathname) => pathname === "/dashboard",
      },
      {
        href: "/dashboard/analytics",
        label: "التحليلات",
        icon: "analytics",
        match: (pathname) => pathname.startsWith("/dashboard/analytics"),
      },
      {
        href: "/dashboard/calendar",
        label: "التقويم",
        icon: "calendar",
        match: (pathname) => pathname.startsWith("/dashboard/calendar"),
      },
      {
        href: "/dashboard/articles",
        label: "مقالاتي",
        icon: "articles",
        match: (pathname) => pathname.startsWith("/dashboard/articles"),
      },
      {
        href: "/dashboard/quizzes",
        label: "اختباراتي",
        icon: "quiz",
        match: (pathname) => pathname.startsWith("/dashboard/quizzes"),
      },
      {
        href: "/dashboard/papers",
        label: "أوراق العمل",
        icon: "papers",
        match: (pathname) => pathname.startsWith("/dashboard/papers"),
      },
      {
        href: "/dashboard/books",
        label: "الكتب الدراسية",
        icon: "books",
        match: (pathname) => pathname.startsWith("/dashboard/books"),
      },
      {
        href: "/dashboard/classes",
        label: "فصولي",
        icon: "teacher",
        match: (pathname) => pathname.startsWith("/dashboard/classes"),
      },
    ],
  },
];

const studentGroups: NavGroup[] = [
  {
    label: "لوحة الطالب",
    items: [
      {
        href: "/dashboard/student",
        label: "الرئيسية والتحليلات",
        icon: "home",
        match: (pathname) => pathname === "/dashboard/student",
      },
      {
        href: "/dashboard/calendar",
        label: "التقويم",
        icon: "calendar",
        match: (pathname) => pathname.startsWith("/dashboard/calendar"),
      },
      {
        href: "/papers",
        label: "أوراق العمل",
        icon: "papers",
        match: (pathname) => pathname.startsWith("/papers"),
      },
      {
        href: "/books",
        label: "الكتب الدراسية",
        icon: "books",
        match: (pathname) => pathname.startsWith("/books"),
      },
      {
        href: "/quiz",
        label: "الاختبارات",
        icon: "quiz",
        match: (pathname) => pathname.startsWith("/quiz"),
      },
      {
        href: "/dashboard/student/classes",
        label: "فصولي الدراسية",
        icon: "teacher",
        match: (pathname) => pathname.startsWith("/dashboard/student/classes"),
      },
    ],
  },
];

function getNavGroups(role: string): NavGroup[] {
  if (isAdmin(role)) return adminGroups;
  if (isTeacher(role)) return teacherGroups;
  return studentGroups;
}

export default function DashboardSidebar({ role, pendingTeachersCount = 0 }: DashboardSidebarProps) {
  const pathname = usePathname();
  const navGroups = getNavGroups(role);

  return (
    <aside className="dashboard-fade-up sticky top-24 h-fit rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm md:static md:top-auto md:p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
        حسابك
      </p>
      <p className="mt-1 text-sm font-bold text-zinc-800">
        {getRoleLabel(role)}
      </p>

      <div className="mt-5 space-y-4 md:mt-4 md:space-y-3">
        {navGroups.map((group) => (
          <section key={group.label} className="space-y-2">
            <p className="px-2 text-xs font-semibold text-zinc-500">
              {group.label}
            </p>

            <nav className="flex flex-col gap-1">
              {group.items.map((item) => {
                const active = item.match(pathname);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-all duration-200 md:px-2.5 md:py-2 ${
                      active
                        ? "border-blue-200 bg-blue-50 text-blue-700"
                        : "border-transparent text-zinc-700 hover:border-zinc-200 hover:bg-zinc-50"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                        active
                          ? "bg-blue-600 text-white"
                          : "bg-zinc-100 text-zinc-500 group-hover:bg-zinc-200"
                      }`}
                    >
                      <SidebarIcon type={item.icon} />
                    </span>
                    <span className="flex-1">{item.label}</span>
                    {item.href === "/dashboard/admin/teachers" && pendingTeachersCount > 0 && (
                      <span className="flex h-5 items-center justify-center rounded-full bg-red-100 px-2 text-xs font-bold text-red-600 ring-1 ring-red-200">
                        {pendingTeachersCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </section>
        ))}
      </div>
    </aside>
  );
}

function SidebarIcon({ type }: { type: NavIcon }) {
  const common = "h-3.5 w-3.5";

  if (type === "home") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-4.5v-4h-3v4H4a1 1 0 0 1-1-1V9.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "books") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M4 4.5A1.5 1.5 0 0 1 5.5 3H16v14H5.5A1.5 1.5 0 0 0 4 18.5V4.5Zm0 0V16"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "papers") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M6 3.5h5l3 3V16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-11a1.5 1.5 0 0 1 1-1.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 3.5V7h3.5M7 10h6M7 13h6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "articles") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M5 4h10M5 8h10M5 12h7M4 3h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "list") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M6 6h10M6 10h10M6 14h10M3.5 6h.01M3.5 10h.01M3.5 14h.01"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (type === "reports") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M10 3 4 6v4c0 3.3 2.2 6.2 6 7 3.8-.8 6-3.7 6-7V6l-6-3Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 7v3.5M10 13h.01"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (type === "teacher") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M10 4 3 7.5 10 11l7-3.5L10 4Zm-4 6.5V13c0 1.7 1.8 3 4 3s4-1.3 4-3v-2.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === "student") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <circle cx="10" cy="7" r="3" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M4.5 16c1.1-2 3-3 5.5-3s4.4 1 5.5 3"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (type === "games") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <rect
          x="2"
          y="6"
          width="16"
          height="10"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M7 11h2m1 0h2M10 10v2M15 11h.01"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M7 4h6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (type === "analytics") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <path
          d="M4 15.5V11m4 4.5V7m4 8.5V9m4 6.5V5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M3.5 16.5h13"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (type === "calendar") {
    return (
      <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
        <rect
          x="3"
          y="4.5"
          width="14"
          height="12.5"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M6 3.5v2M14 3.5v2M3 8h14"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M6.5 10.5h2.5M11 10.5h2.5M6.5 13h2.5M11 13h2.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg className={common} viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M4 4h12v12H4zM7 7h6v6H7z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
