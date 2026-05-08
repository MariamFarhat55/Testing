"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";

type RegisterFormProps = {
  callbackUrl: string;
};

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

export default function RegisterForm({
  callbackUrl,
}: RegisterFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [teacherSubject, setTeacherSubject] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [grade, setGrade] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const noStudentGrades = role === "STUDENT" && STUDENT_GRADES.length === 0;

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }

    if (role === "STUDENT" && !grade) {
      setError("يرجى اختيار الصف الدراسي");
      return;
    }

    if (noStudentGrades) {
      setError("لا توجد صفوف دراسية متاحة حالياً لإكمال التسجيل");
      return;
    }

    if (role === "TEACHER") {
      const phoneRegex = /^[0-9+\s\-]{8,20}$/;
      if (!whatsappNumber || !phoneRegex.test(whatsappNumber.trim())) {
        setError("يرجى إدخال رقم واتساب صحيح");
        return;
      }
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          grade: role === "STUDENT" ? grade : undefined,
          teacherSubject: role === "TEACHER" ? teacherSubject : undefined,
          whatsappNumber: role === "TEACHER" ? whatsappNumber.trim() : undefined,
        }),
      });

      const data: { error?: string; pendingApproval?: boolean } =
        await response.json();

      if (!response.ok) {
        setError(data.error || "تعذر إنشاء الحساب حالياً");
        return;
      }

      if (data.pendingApproval) {
        router.push("/auth/login?registered=teacher");
      } else {
        router.push(
          `/auth/login?registered=1&callbackUrl=${encodeURIComponent(callbackUrl)}`,
        );
      }
    } catch {
      setError("حدث خطأ غير متوقع، حاول مرة أخرى");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-black">نوع الحساب</p>
        <div className="grid grid-cols-2 gap-2">
          <label
            className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
              role === "STUDENT"
                ? "border-accennt bg-accennt/10 text-accennt"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            <input
              type="radio"
              name="roleSelector"
              value="STUDENT"
              checked={role === "STUDENT"}
              onChange={() => setRole("STUDENT")}
              className="sr-only"
            />
            <span>طالب</span>
          </label>
          <label
            className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
              role === "TEACHER"
                ? "border-accennt bg-accennt/10 text-accennt"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            <input
              type="radio"
              name="roleSelector"
              value="TEACHER"
              checked={role === "TEACHER"}
              onChange={() => setRole("TEACHER")}
              className="sr-only"
            />
            <span>معلم</span>
          </label>
        </div>
        {role === "TEACHER" ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            حسابات المعلمين تحتاج موافقة المدير قبل تفعيل تسجيل الدخول.
          </p>
        ) : null}
      </div>

      {role === "STUDENT" ? (
        <div className="space-y-1">
          <label className="text-sm text-black" htmlFor="grade">
            الصف الدراسي
          </label>
          <select
            id="grade"
            value={grade}
            onChange={(event) => setGrade(event.target.value)}
            className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-accennt focus:outline-none focus:ring-2 focus:ring-accennt"
            disabled={!STUDENT_GRADES.length}
            required
          >
            <option value="" disabled>
              اختر الصف الدراسي
            </option>
            {STUDENT_GRADES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {!STUDENT_GRADES.length ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              لا توجد صفوف دراسية متاحة حالياً، لذلك تم تعطيل تسجيل الطالب حتى
              يتم إعدادها من لوحة التحكم.
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-1">
        <label className="text-sm text-black" htmlFor="name">
          الاسم الكامل
        </label>
        <Input
          id="name"
          className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm text-black" htmlFor="email">
          البريد الإلكتروني
        </label>
        <Input
          id="email"
          type="email"
          className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          dir="ltr"
          required
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm text-black" htmlFor="password">
          كلمة المرور
        </label>
        <Input
          id="password"
          type="password"
          className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          dir="ltr"
          required
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm text-black" htmlFor="confirmPassword">
          تأكيد كلمة المرور
        </label>
        <Input
          id="confirmPassword"
          type="password"
          className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          dir="ltr"
          required
        />
      </div>

      {role === "TEACHER" ? (
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm text-black" htmlFor="teacherSubject">
              المادة التي تقوم بتدريسها <span className="text-red-500">*</span>
            </label>
            <Input
              id="teacherSubject"
              className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
              value={teacherSubject}
              onChange={(event) => setTeacherSubject(event.target.value)}
              placeholder="مثال: الرياضيات، العلوم، اللغة العربية..."
              required={role === "TEACHER"}
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm text-black" htmlFor="whatsappNumber">
              رقم الواتساب <span className="text-red-500">*</span>
            </label>
            <Input
              id="whatsappNumber"
              className="h-10 border-zinc-300 bg-white focus-visible:ring-2 focus-visible:ring-accennt"
              value={whatsappNumber}
              onChange={(event) => setWhatsappNumber(event.target.value)}
              placeholder="مثال: +966500000000"
              dir="ltr"
              required={role === "TEACHER"}
            />
          </div>
        </div>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="submit"
        className="w-full rounded-md bg-accennt py-2 font-semibold text-white hover:bg-accennt/90 disabled:opacity-70"
        disabled={loading || noStudentGrades}
      >
        {loading ? "جاري إنشاء الحساب..." : "إنشاء حساب"}
      </button>
    </form>
  );
}
