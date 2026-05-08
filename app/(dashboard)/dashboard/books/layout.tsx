import { requireTeacherOrAdminSession } from "@/lib/auth-guards";

export default async function DashboardBooksLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireTeacherOrAdminSession();
  return <>{children}</>;
}
