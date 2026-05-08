"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import type { PublicQuizFilters, QuizFilterOptions } from "@/lib/quizzes";

type QuizFiltersProps = {
  options: QuizFilterOptions;
  filters: PublicQuizFilters;
};

const TYPE_OPTIONS = [
  { value: "interactive", label: "اختبار تفاعلي" },
  { value: "pdf", label: "اختبار PDF" },
] as const;

export default function QuizFilters({ options, filters }: QuizFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateFilter = (name: keyof PublicQuizFilters, value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }

    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname);
  };

  const resetFilters = () => {
    router.push(pathname);
  };

  return (
    <section className="rounded-3xl border border-zinc-200/80 bg-white p-4 shadow-sm md:rounded-2xl">
      <div className="grid grid-cols-5 gap-3 lg:grid-cols-3 md:grid-cols-1">
        <FilterSelect
          label="المادة"
          value={filters.subject || ""}
          options={options.subjects}
          onChange={(value) => updateFilter("subject", value)}
        />
        <FilterSelect
          label="المرحلة"
          value={filters.stage || ""}
          options={options.stages}
          onChange={(value) => updateFilter("stage", value)}
        />
        <FilterSelect
          label="الصف الدراسي"
          value={filters.grade || ""}
          options={options.grades}
          onChange={(value) => updateFilter("grade", value)}
        />
        <FilterSelect
          label="الفصل الدراسي"
          value={filters.semester || ""}
          options={options.semesters}
          onChange={(value) => updateFilter("semester", value)}
        />
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-zinc-500" htmlFor="quiz-type">
            النوع
          </label>
          <select
            id="quiz-type"
            value={filters.type || ""}
            onChange={(event) => updateFilter("type", event.target.value)}
            className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-700 outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          >
            <option value="">كل الأنواع</option>
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={resetFilters}
          className="h-10 rounded-lg border border-zinc-300 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          مسح الفلاتر
        </button>
      </div>
    </section>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const id = `quiz-filter-${label}`;

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-bold text-zinc-500" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-700 outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
      >
        <option value="">الكل</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
