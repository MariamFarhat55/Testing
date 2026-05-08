import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function format(...ch) {
  if (ch[-1] === null) {
    ch.pop();
  }
  return ch.join('/');
}

export const coloring = (num) => {
  if (num === 100) return 'green';
  else if (num < 100 && num >= 85) return 'green';
  else if (num < 85 && num >= 70) return 'yellow';
  else if (num < 70 && num >= 60) return 'yellow';
  else if (num < 60) return 'red';
};

export function parseTimeToSeconds(time: string): number {
  const [minutes, seconds] = time.split(':').map(Number);
  return minutes * 60 + seconds;
}

export function getGradeSortOrder(name: string): number {
  const normalized = name.replace("الصف", "").replace("صف", "").trim();
  
  let score = 999;
  
  const isPrimary = normalized.includes("ابتدائي") || normalized.includes("الابتدائي");
  const isMiddle = normalized.includes("متوسط") || normalized.includes("المتوسط");
  const isHigh = normalized.includes("ثانوي") || normalized.includes("الثانوي") || normalized.includes("الثانوية");

  const isFirst = normalized.includes("اول") || normalized.includes("الأول") || normalized.includes("الاول");
  const isSecond = normalized.includes("ثاني") || normalized.includes("الثاني");
  const isThird = normalized.includes("ثالث") || normalized.includes("الثالث");
  const isFourth = normalized.includes("رابع") || normalized.includes("الرابع");
  const isFifth = normalized.includes("خامس") || normalized.includes("الخامس");
  const isSixth = normalized.includes("سادس") || normalized.includes("السادس");

  if (isPrimary) {
    if (isFirst) score = 1;
    else if (isSecond) score = 2;
    else if (isThird) score = 3;
    else if (isFourth) score = 4;
    else if (isFifth) score = 5;
    else if (isSixth) score = 6;
  } else if (isMiddle) {
    if (isFirst) score = 7;
    else if (isSecond) score = 8;
    else if (isThird) score = 9;
  } else if (isHigh) {
    if (isFirst) score = 10;
    else if (isSecond) score = 11;
    else if (isThird) score = 12;
  }

  return score;
}

export function sortGrades<T extends { name: string }>(grades: T[]): T[] {
  return grades.sort((a, b) => {
    const orderA = getGradeSortOrder(a.name);
    const orderB = getGradeSortOrder(b.name);

    if (orderA !== 999 && orderB !== 999) {
      return orderA - orderB;
    }
    if (orderA !== 999) return -1;
    if (orderB !== 999) return 1;

    return a.name.localeCompare(b.name, "ar");
  });
}

export function formatGradeName(name: string): string {
  const score = getGradeSortOrder(name);
  switch (score) {
    case 1: return "الأول الابتدائي";
    case 2: return "الثاني الابتدائي";
    case 3: return "الثالث الابتدائي";
    case 4: return "الرابع الابتدائي";
    case 5: return "الخامس الابتدائي";
    case 6: return "السادس الابتدائي";
    case 7: return "أول متوسط";
    case 8: return "ثاني متوسط";
    case 9: return "ثالث متوسط";
    case 10: return "أول ثانوي";
    case 11: return "ثاني ثانوي";
    case 12: return "ثالث ثانوي";
    default: return name;
  }
}

export function sortGradeStrings(grades: string[]): string[] {
  return grades.sort((a, b) => {
    const orderA = getGradeSortOrder(a);
    const orderB = getGradeSortOrder(b);

    if (orderA !== 999 && orderB !== 999) {
      return orderA - orderB;
    }
    if (orderA !== 999) return -1;
    if (orderB !== 999) return 1;

    return a.localeCompare(b, "ar");
  });
}
