"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Menu } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getDashboardEntryLabel } from "@/lib/permissions";
import logo from "@/public/logo1.png";

import Clock from "./Clock";

const NAV_ITEMS = [
  { href: "/", label: "الرئيسية" },
  { href: "/books", label: "الكتب" },
  { href: "/papers", label: "أوراق العمل" },
  { href: "/articles", label: "المقالات" },
  { href: "/quiz", label: "الاختبارات" },
  { href: "/games", label: "الألعاب", guestOnly: true },
];

const AUTH_ITEMS = [
  { href: "/auth/login", label: "تسجيل الدخول" },
  { href: "/auth/register", label: "إنشاء حساب" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [toggleMenu, setToggleMenu] = React.useState(false);

  React.useEffect(() => {
    setToggleMenu(false);
  }, [pathname]);

  const isNavActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const isAuthenticated = status === "authenticated" && Boolean(session?.user);
  const userName =
    session?.user?.name?.trim() ||
    session?.user?.email?.split("@")[0] ||
    "المستخدم";
  const dashboardHref =
    session?.user?.role === "ADMIN"
      ? "/dashboard"
      : session?.user?.role === "TEACHER"
        ? "/dashboard/teacher"
        : "/dashboard/student";
  const dashboardLabel = getDashboardEntryLabel(session?.user?.role);

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.guestOnly) {
      return status === "unauthenticated";
    }
    return true;
  });

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xl sm:px-4">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 lg:gap-3">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 rounded-2xl p-1 lg:flex-1"
        >
          <Image
            src={logo}
            alt="شعار مكتبة المعلمين"
            width={132}
            height={58}
            className="h-auto w-[118px] shrink-0 sm:w-[132px]"
          />
          <div className="min-w-0 lg:hidden">
            <p className="truncate text-sm font-black text-zinc-950">
              مكتبة المعلمين
            </p>
          </div>
        </Link>

        <div className="flex flex-1 items-center justify-center lg:hidden">
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-50/80 p-1.5">
            {visibleNavItems.map((item) => {
              const isActive = isNavActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-10 items-center whitespace-nowrap rounded-xl border-b-2 px-4 text-sm font-extrabold transition-colors xl:px-3 xl:text-[13px] ${
                    isActive
                      ? "border-blue-900 bg-white text-blue-950"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {status === "loading" ? (
              <div className="h-10 w-16 animate-pulse rounded-xl bg-slate-200/60" />
            ) : isAuthenticated ? (
              <Link
                href="/classes"
                aria-current={isNavActive("/classes") ? "page" : undefined}
                className={`flex h-10 animate-in fade-in zoom-in-95 duration-300 items-center whitespace-nowrap rounded-xl border-b-2 px-4 text-sm font-extrabold transition-colors xl:px-3 xl:text-[13px] ${
                  isNavActive("/classes")
                    ? "border-blue-900 bg-white text-blue-950"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                الفصول
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2 text-right lg:hidden">
            <div className="mt-1 text-[11px] font-semibold text-slate-500">
              <Clock />
            </div>
          </div>

          {status === "loading" ? (
            <>
              <div className="h-10 w-24 animate-pulse rounded-lg bg-slate-200/60" />
              <div className="h-10 w-24 animate-pulse rounded-lg bg-slate-200/60" />
            </>
          ) : isAuthenticated ? (
            <>
              <Link
                href={dashboardHref}
                className="flex h-10 animate-in fade-in zoom-in-95 duration-300 items-center whitespace-nowrap rounded-lg border border-blue-900 bg-blue-900 px-4 text-sm font-extrabold text-white transition-colors hover:bg-blue-800 xl:px-3 xl:text-[13px]"
              >
                {dashboardLabel}
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex h-10 animate-in fade-in zoom-in-95 duration-300 items-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 text-sm font-extrabold text-slate-700 transition-colors hover:bg-slate-50 xl:px-3 xl:text-[13px]"
              >
                تسجيل الخروج
              </button>
            </>
          ) : (
            AUTH_ITEMS.map((item, index) => {
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-10 animate-in fade-in zoom-in-95 duration-300 items-center whitespace-nowrap rounded-lg border px-4 text-sm font-extrabold transition-colors xl:px-3 xl:text-[13px] ${
                    index === 0
                      ? isActive
                        ? "border-blue-900 bg-blue-900 text-white"
                        : "border-blue-900 bg-blue-900 text-white hover:bg-blue-800"
                      : isActive
                        ? "border-slate-400 bg-slate-100 text-slate-900"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })
          )}
        </div>

        <Sheet open={toggleMenu} onOpenChange={setToggleMenu}>
          <button
            type="button"
            onClick={() => setToggleMenu(true)}
            className="hidden shrink-0 items-center rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm transition-colors hover:bg-slate-50 lg:inline-flex"
            aria-label="فتح القائمة"
            aria-expanded={toggleMenu}
          >
            <Menu className="h-5 w-5" />
          </button>

          <SheetContent
            side="right"
            className="hidden w-[88vw] max-w-[360px] overflow-hidden border-l border-slate-200 bg-white p-0 lg:flex"
          >
            <div className="flex h-full flex-col">
              <SheetHeader className="border-b border-slate-200 bg-slate-50/80 px-5 py-5 text-right">
                <div className="flex items-center gap-3 pr-10">
                  <Image
                    src={logo}
                    alt="شعار مكتبة المعلمين"
                    width={88}
                    height={40}
                    className="h-auto w-[88px] shrink-0"
                  />
                  <div className="min-w-0">
                    <SheetTitle className="truncate text-base font-black text-slate-950">
                      مكتبة المعلمين
                    </SheetTitle>
                    <SheetDescription className="mt-1 text-xs font-semibold leading-6 text-slate-500">
                      التنقل الرئيسي للمنصة التعليمية
                    </SheetDescription>
                  </div>
                </div>

                {isAuthenticated ? (
                  <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <p className="text-xs font-bold text-slate-500">
                      الحساب الحالي
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-slate-900">
                      {userName}
                    </p>
                  </div>
                ) : null}
              </SheetHeader>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                <div className="mb-3 text-right text-xs font-bold tracking-wide text-slate-400">
                  الأقسام
                </div>

                <div className="space-y-1.5">
                  {visibleNavItems.map((item) => {
                    const isActive = isNavActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setToggleMenu(false)}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex min-h-12 items-center justify-between rounded-2xl px-4 py-3 text-right text-sm font-extrabold transition-colors ${
                          isActive
                            ? "bg-blue-900 text-white shadow-sm"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span>{item.label}</span>
                        <span
                          className={`text-xs font-black ${
                            isActive ? "text-blue-100" : "text-slate-300"
                          }`}
                        >
                          {isActive ? "•" : "—"}
                        </span>
                      </Link>
                    );
                  })}

                  {status === "loading" ? (
                    <div className="h-12 w-full animate-pulse rounded-2xl bg-slate-200/60" />
                  ) : isAuthenticated ? (
                    <Link
                      href="/classes"
                      onClick={() => setToggleMenu(false)}
                      aria-current={isNavActive("/classes") ? "page" : undefined}
                      className={`flex min-h-12 animate-in fade-in slide-in-from-right-4 duration-300 items-center justify-between rounded-2xl px-4 py-3 text-right text-sm font-extrabold transition-colors ${
                        isNavActive("/classes")
                          ? "bg-blue-900 text-white shadow-sm"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span>الفصول</span>
                      <span
                        className={`text-xs font-black ${
                          isNavActive("/classes") ? "text-blue-100" : "text-slate-300"
                        }`}
                      >
                        {isNavActive("/classes") ? "•" : "—"}
                      </span>
                    </Link>
                  ) : null}
                </div>

                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                  <p className="text-right text-xs font-bold text-slate-500">
                    {isAuthenticated
                      ? "إدارة الحساب"
                      : "الدخول إلى المنصة"}
                  </p>

                  <div className="mt-3 grid gap-2">
                    {status === "loading" ? (
                      <>
                        <div className="h-[46px] w-full animate-pulse rounded-2xl bg-slate-200/60" />
                        <div className="h-[46px] w-full animate-pulse rounded-2xl bg-slate-200/60" />
                      </>
                    ) : isAuthenticated ? (
                      <>
                        <Link
                          href={dashboardHref}
                          onClick={() => setToggleMenu(false)}
                          className="block rounded-2xl border border-blue-900 bg-blue-900 px-4 py-3 text-center text-sm font-extrabold text-white transition-colors hover:bg-blue-800"
                        >
                          {dashboardLabel}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setToggleMenu(false);
                            signOut({ callbackUrl: "/" });
                          }}
                          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-extrabold text-slate-700 transition-colors hover:bg-slate-100"
                        >
                          تسجيل الخروج
                        </button>
                      </>
                    ) : (
                      AUTH_ITEMS.map((item) => {
                        const isActive = pathname.startsWith(item.href);

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setToggleMenu(false)}
                            aria-current={isActive ? "page" : undefined}
                            className={`rounded-2xl border px-4 py-3 text-center text-sm font-extrabold transition-colors ${
                              item.href === "/auth/login"
                                ? "border-blue-900 bg-blue-900 text-white hover:bg-blue-800"
                                : isActive
                                  ? "border-slate-400 bg-slate-100 text-slate-900"
                                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {item.label}
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 bg-white px-4 py-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-3">
                  <Clock />
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
