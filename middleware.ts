import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import type { NextAuthConfig } from "next-auth";

// inline auth config to avoid @/lib/ imports - Edge Runtime does not support them
const authConfig = {
  providers: [],
  secret: process.env.AUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/login",
  },
} satisfies NextAuthConfig;

const { auth } = NextAuth(authConfig);

export default auth((request) => {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  if (!request.auth?.user) {
    const loginUrl = new URL("/auth/login", request.nextUrl);
    loginUrl.searchParams.set(
      "callbackUrl",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
