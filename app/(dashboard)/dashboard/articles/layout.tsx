import { redirect } from "next/navigation";

import { requireSession } from "@/lib/auth-guards";
import { isAdmin, isTeacher } from "@/lib/permissions";

export default async function DashboardArticlesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireSession();

  if (!isAdmin(session.user.role) && !isTeacher(session.user.role)) {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
