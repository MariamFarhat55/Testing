import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireSession } from "@/lib/auth-guards";
import { getProfileSettingsData } from "@/lib/profile-settings";

import ProfileSettingsSessionSync from "./ProfileSettingsSessionSync";
import {
  updateDisplayNameAction,
  updatePasswordAction,
  updateStudentGradeAction,
} from "./actions";

const SUCCESS_MESSAGES: Record<string, string> = {
  "name-updated": "تم تحديث الاسم بنجاح.",
  "grade-updated": "تم تحديث الصف الدراسي بنجاح.",
};

type ProfileSettingsPageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

export default async function ProfileSettingsPage({
  searchParams,
}: ProfileSettingsPageProps) {
  const session = await requireSession();
  const params = await searchParams;
  const profile = await getProfileSettingsData(Number(session.user.id));
  const successMessage = params.success ? SUCCESS_MESSAGES[params.success] : "";

  const STUDENT_GRADES = [
    "اول ابتدائي",
    "ثاني ابتدائي",
    "ثالث ابتدائي",
    "رابع ابتدائي",
    "خامس ابتدائي",
    "سادس ابتدائي",
    "اول متوسط",
    "ثاني متوسط",
    "ثالث متوسط",
    "اول ثانوي",
    "ثاني ثانوي",
    "ثالث ثانوي",
  ];

  return (
    <main className="w-full space-y-5 md:space-y-4">
      <RouteFeedbackToast
        successMessage={successMessage}
        errorMessage={params.error}
      />
      <ProfileSettingsSessionSync
        enabled={params.success === "name-updated"}
        nextName={profile.name}
      />

      <section className="dashboard-fade-up overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-l from-blue-50 via-white to-indigo-50 p-5 shadow-sm md:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <span className="inline-flex rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-xs font-semibold text-blue-700">
              الحساب الشخصي
            </span>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-zinc-900 md:text-xl">
                إعدادات الملف الشخصي
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-zinc-600">
                من هنا يمكنك تعديل الاسم الظاهر داخل المنصة أو تغيير كلمة
                المرور، ويمكن للطالب أيضاً حفظ صفه الدراسي ليتبقى محفوظاً داخل
                حسابه.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/70 bg-white/80 px-4 py-3 text-sm shadow-sm backdrop-blur">
            <p className="text-zinc-500">البريد الإلكتروني</p>
            <p className="mt-1 font-bold text-zinc-900" dir="ltr">
              {profile.email}
            </p>
          </div>
        </div>
      </section>

      {successMessage ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMessage}
        </div>
      ) : null}

      {params.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.error}
        </div>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="dashboard-fade-up dashboard-stagger-1 rounded-2xl border-zinc-200 shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-lg text-zinc-900">
              البيانات الأساسية
            </CardTitle>
            <p className="text-sm text-zinc-600">
              عدّل الاسم الذي يظهر في لوحة التحكم وواجهة الموقع.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <form action={updateDisplayNameAction} className="space-y-5">
              <div className="space-y-2">
                <Label
                  htmlFor="displayName"
                  className="text-sm font-semibold text-zinc-700"
                >
                  الاسم المعروض
                </Label>
                <Input
                  id="displayName"
                  name="displayName"
                  defaultValue={profile.name}
                  placeholder="اكتب الاسم الذي يظهر في حسابك"
                  className="h-11 rounded-xl border-zinc-300 bg-white"
                  dir="rtl"
                  required
                />
              </div>

              <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/80 p-4 text-sm text-zinc-600">
                سيتم تحديث الاسم في الواجهة بعد الحفظ مباشرة.
              </div>

              <button
                type="submit"
                className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                حفظ الاسم
              </button>
            </form>
          </CardContent>
        </Card>

        <Card className="dashboard-fade-up dashboard-stagger-2 rounded-2xl border-zinc-200 shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-lg text-zinc-900">
              تغيير كلمة المرور
            </CardTitle>
            <p className="text-sm text-zinc-600">
              بعد تغيير كلمة المرور سيتم تسجيل خروجك تلقائياً لحماية الحساب.
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            <form action={updatePasswordAction} className="space-y-4">
              <PasswordField
                id="currentPassword"
                label="كلمة المرور الحالية"
                placeholder="••••••••"
                autoComplete="current-password"
              />
              <PasswordField
                id="newPassword"
                label="كلمة المرور الجديدة"
                placeholder="••••••••"
                autoComplete="new-password"
              />
              <PasswordField
                id="confirmPassword"
                label="تأكيد كلمة المرور الجديدة"
                placeholder="••••••••"
                autoComplete="new-password"
              />

              <button
                type="submit"
                className="h-11 rounded-xl bg-zinc-900 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800"
              >
                تغيير كلمة المرور
              </button>
            </form>
          </CardContent>
        </Card>
      </section>

      {profile.role === "STUDENT" ? (
        <Card className="dashboard-fade-up dashboard-stagger-3 rounded-2xl border-zinc-200 shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-lg text-zinc-900">
              الصف الدراسي
            </CardTitle>
            <p className="text-sm text-zinc-600">
              اختر صفك الدراسي من القائمة المعتمدة حتى يبقى محفوظاً داخل حسابك.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <form action={updateStudentGradeAction} className="space-y-5">
              <div className="space-y-2">
                <Label
                  htmlFor="grade"
                  className="text-sm font-semibold text-zinc-700"
                >
                  الصف الحالي
                </Label>
                <select
                  id="grade"
                  name="grade"
                  defaultValue={profile.grade || ""}
                  className="h-11 w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900"
                  required
                >
                  <option value="" disabled>
                    اختر الصف الدراسي
                  </option>
                  {STUDENT_GRADES.map((grade) => (
                    <option key={grade} value={grade}>
                      {grade}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/80 p-4 text-sm text-zinc-600">
                سيتم حفظ الصف الدراسي في حسابك دون تغيير أي فلاتر تلقائياً في
                صفحات الكتب أو أوراق العمل.
              </div>

              <button
                type="submit"
                className="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                حفظ الصف الدراسي
              </button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <section className="dashboard-fade-up dashboard-stagger-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm md:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              حالة الحساب الحالية
            </h3>
            <p className="mt-1 text-sm text-zinc-600">
              راجع بياناتك الحالية قبل إجراء أي تعديل على الملف الشخصي.
            </p>
          </div>

          <div className="grid gap-2 text-sm text-zinc-600 md:w-full">
            <InfoTile label="الاسم الحالي" value={profile.name} />
            <InfoTile label="نوع الحساب" value={getRoleLabel(profile.role)} />
            {profile.role === "STUDENT" ? (
              <InfoTile
                label="الصف الدراسي"
                value={profile.grade || "غير محدد حتى الآن"}
              />
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}

function getRoleLabel(role: "STUDENT" | "TEACHER" | "ADMIN"): string {
  switch (role) {
    case "ADMIN":
      return "مدير";
    case "TEACHER":
      return "معلم";
    default:
      return "طالب";
  }
}

interface PasswordFieldProps {
  id: string;
  label: string;
  placeholder: string;
  autoComplete: string;
}

function PasswordField({
  id,
  label,
  placeholder,
  autoComplete,
}: PasswordFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-semibold text-zinc-700">
        {label}
      </Label>
      <Input
        id={id}
        name={id}
        type="password"
        placeholder={placeholder}
        className="h-11 rounded-xl border-zinc-300 bg-white"
        dir="ltr"
        autoComplete={autoComplete}
        required
      />
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
      <p className="text-xs font-semibold text-zinc-500">{label}</p>
      <p className="mt-1 font-bold text-zinc-900">{value}</p>
    </div>
  );
}
