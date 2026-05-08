import { prisma } from "@/lib/db";
import { sortGrades } from "@/lib/utils";

export const STATIC_STAGES = [
  "المرحلة الابتدائية",
  "المرحلة المتوسطة",
  "المرحلة الثانوية",
];

export const STATIC_GRADES = [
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

export const STATIC_SEMESTERS = [
  "الفصل الدراسي الاول",
  "الفصل الدراسي الثاني",
];


function normalizeName(value: FormDataEntryValue | string | null): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().replace(/\s+/g, " ");
}

function validateName(value: FormDataEntryValue | string | null): string {
  const normalized = normalizeName(value);

  if (!normalized) {
    throw new Error("الاسم مطلوب.");
  }

  return normalized;
}
export async function listBookTaxonomyOptions(): Promise<{
  stages: string[];
  grades: string[];
  subjects: string[];
  semesters: string[];
}> {
  const subjects = await prisma.bookSubject.findMany({
    orderBy: { name: "asc" },
    select: { name: true },
  });

  return {
    stages: STATIC_STAGES,
    grades: STATIC_GRADES,
    subjects: subjects.map((item) => item.name),
    semesters: STATIC_SEMESTERS,
  };
}

export async function listBookTaxonomyManagementOptions(): Promise<{
  stages: { id: number; name: string }[];
  grades: { id: number; name: string }[];
  subjects: { id: number; name: string }[];
  semesters: { id: number; name: string }[];
}> {
  const subjects = await prisma.bookSubject.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return {
    stages: STATIC_STAGES.map((name, i) => ({ id: i + 1, name })),
    grades: STATIC_GRADES.map((name, i) => ({ id: i + 1, name })),
    subjects,
    semesters: STATIC_SEMESTERS.map((name, i) => ({ id: i + 1, name })),
  };
}

export async function listBookGradeOptions(): Promise<string[]> {
  return STATIC_GRADES;
}

export async function hasBookGrade(name: string): Promise<boolean> {
  const normalized = normalizeName(name);

  if (!normalized) {
    return false;
  }

  return STATIC_GRADES.includes(normalized);
}

export async function createBookStage(formData: FormData): Promise<void> {
  const name = validateName(normalizeName(formData.get("name")));
  await prisma.bookStage.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

export async function createBookGrade(formData: FormData): Promise<void> {
  const name = validateName(normalizeName(formData.get("name")));
  await prisma.bookGrade.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

export async function createBookSemester(formData: FormData): Promise<void> {
  const name = validateName(normalizeName(formData.get("name")));
  await prisma.bookSemester.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

export async function createBookSubject(formData: FormData): Promise<void> {
  const name = validateName(normalizeName(formData.get("name")));
  await prisma.bookSubject.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

export async function ensureBookTaxonomyExists(input: {
  stage: string;
  grade: string;
  subject: string;
  semester: string;
}): Promise<void> {
  const stage = STATIC_STAGES.includes(input.stage);
  const grade = STATIC_GRADES.includes(input.grade);
  const semester = STATIC_SEMESTERS.includes(input.semester);

  const subject = await prisma.bookSubject.findUnique({
    where: { name: input.subject },
    select: { id: true },
  });

  if (!stage || !grade || !subject || !semester) {
    throw new Error(
      "المرحلة أو الصف أو المادة أو الفصل غير موجود في القوائم المعتمدة.",
    );
  }
}

export async function deleteBookStage(id: number): Promise<void> {
  await prisma.bookStage.delete({
    where: { id },
  });
}

export async function deleteBookGrade(id: number): Promise<void> {
  await prisma.bookGrade.delete({
    where: { id },
  });
}

export async function deleteBookSemester(id: number): Promise<void> {
  await prisma.bookSemester.delete({
    where: { id },
  });
}

export async function deleteBookSubject(id: number): Promise<void> {
  await prisma.bookSubject.delete({
    where: { id },
  });
}
