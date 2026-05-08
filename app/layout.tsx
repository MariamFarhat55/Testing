import { Tajawal } from "next/font/google";
import "@/public/css/globals.css";
import "./index.css";
import Providers from "./Providers";
import type { Metadata } from "next";

import { Toaster } from "@/components/ui/sonner";
import Navbar from "@/components/big/Navbar";
import Footer from "@/components/big/Footer";

//env.config({ path: "./config.env" });

const tajawal = Tajawal({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-arabic",
  weight: ["200", "300", "400", "500", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "الكتب الدراسية 1447",
  description: "",
};

import { auth } from "@/lib/auth";

export default async function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html
      lang={`ar`}
      dir="rtl"
      suppressHydrationWarning
      className={`${tajawal.variable} antialiased `}
    >
      <body className="bg-gradient-to-b from-slate-100 via-slate-50 to-white text-zinc-900">
        <Providers session={session}>
          <Navbar />
          <div className="relative z-10 flex justify-center min-h-[60vh]">
            {children}
          </div>
          <Footer />
          <Toaster position="top-center" richColors closeButton />
        </Providers>
      </body>
    </html>
  );
}
