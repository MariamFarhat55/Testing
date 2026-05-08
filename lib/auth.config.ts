import type { NextAuthConfig } from "next-auth";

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

export default authConfig;
