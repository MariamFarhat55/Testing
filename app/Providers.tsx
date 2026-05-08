"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { Session } from "next-auth";
import { ReduxProvider } from "@/components/ReduxProvider";

export default function Providers({ children, session }: { children: React.ReactNode, session: Session | null }) {
  return (
    <SessionProvider session={session}>
      <ThemeProvider defaultTheme="system" attribute="class">
        <ReduxProvider>
          {children}
        </ReduxProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
