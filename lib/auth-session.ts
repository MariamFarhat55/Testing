import NextAuth from "next-auth";

import authConfig from "@/lib/auth.config";

// استخدام authConfig فقط (بدون Prisma) لأن middleware يعمل على Edge Runtime
// وهو لا يدعم Node.js modules مثل Prisma أو bcryptjs
export const { auth } = NextAuth(authConfig);
