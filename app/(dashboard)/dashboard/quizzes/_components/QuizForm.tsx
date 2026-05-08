"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useRef } from "react";
import { useFormStatus } from "react-dom";
import * as Popover from "@radix-ui/react-popover";
import * as Checkbox from "@radix-ui/react-checkbox";
import { UploadCloud, FileText, Trash2, Download, Eye } from "lucide-react";

type QuestionItem = {
  clientId: string;
  body: string;
  initialImagePath?: string | null;
  imagePath?: string | null;
  options: string[];
  correctIndex: number;
};

type QuizFormDefaults = {
  title: string;
  subject: string;
  stage: string;
  grade: string;
  semester: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  questions: Array<Omit<QuestionItem, "clientId">>;
  classId?: number | null;
  pdfUrl?: string | null;
  pdfName?: string | null;
  pdfSize?: number | null;
  pdfMimeType?: string | null;
};

export type ClassOption = {
  id: number;
  name: string;
};

import { formatGradeName } from "@/lib/utils";

type QuizFormProps = {
  title: string;
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  defaultValues?: Partial<QuizFormDefaults>;
  quizId?: number;
  errorMessage?: string;
  canControlStatus?: boolean;
  defaultClassId?: number;
  allClasses?: ClassOption[];
  defaultClassIds?: number[];
  stageOptions?: string[];
  gradeOptions?: string[];
  subjectOptions?: string[];
  semesterOptions?: string[];
  isPdfMode?: boolean;
};

function createQuestionItem(
  question?: Partial<Omit<QuestionItem, "clientId">>,
  clientId?: string,
): QuestionItem {
  return {
    clientId: clientId || createClientQuestionId(),
    body: question?.body || "",
    initialImagePath: question?.imagePath || null,
    imagePath: question?.imagePath || null,
    options:
      question?.options && question.options.length >= 2
        ? question.options
        : ["", "", "", ""],
    correctIndex: question?.correctIndex ?? 0,
  };
}

function createClientQuestionId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `question-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function QuizForm({
  title,
  action,
  submitLabel,
  defaultValues,
  quizId,
  errorMessage,
  canControlStatus = true,
  defaultClassId,
  allClasses = [],
  defaultClassIds = [],
  stageOptions = [],
  gradeOptions = [],
  subjectOptions = [],
  semesterOptions = [],
  isPdfMode = false,
}: QuizFormProps) {
  const [mode, setMode] = useState<"MANUAL" | "PDF">(
    isPdfMode || defaultValues?.pdfUrl ? "PDF" : "MANUAL"
  );
  const [questions, setQuestions] = useState<QuestionItem[]>(() => {
    if (defaultValues?.questions?.length) {
      return defaultValues.questions.map((question, index) =>
        createQuestionItem(
          {
            body: question.body,
            imagePath: question.imagePath,
            options:
              question.options.length >= 2
                ? question.options
                : ["", "", "", ""],
            correctIndex: question.correctIndex,
          },
          `question-${index + 1}`,
        ),
      );
    }

    return [createQuestionItem(undefined, "question-1")];
  });

  const [selectedClassIds, setSelectedClassIds] = useState<number[]>(
    () => defaultClassIds,
  );
  const [classDropdownOpen, setClassDropdownOpen] = useState(false);
  const [assignToAll, setAssignToAll] = useState(
    quizId ? (defaultValues?.classId === null && defaultClassIds.length === 0) : false
  );

  const payload = useMemo(() => JSON.stringify(questions), [questions]);

  return (
    <main className="w-full">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-4 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-zinc-900 md:text-xl">
            {title}
          </h1>
          <p className="text-sm text-zinc-600">
            أنشئ اختباراً منظماً مع مؤقت وعدد محاولات لكل طالب.
          </p>
        </div>

        {errorMessage ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errorMessage}
          </div>
        ) : null}

        <form action={action} className="space-y-4">
          <div className="flex w-full items-center justify-start gap-4 border-b border-zinc-200 pb-2">
            <button
              type="button"
              onClick={() => setMode("MANUAL")}
              className={`pb-2 text-sm font-semibold transition-colors ${
                mode === "MANUAL"
                  ? "border-b-2 border-sky-600 text-sky-600"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              إنشاء الاختبار يدوياً
            </button>
            <button
              type="button"
              onClick={() => setMode("PDF")}
              className={`pb-2 text-sm font-semibold transition-colors ${
                mode === "PDF"
                  ? "border-b-2 border-sky-600 text-sky-600"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              رفع الاختبار كملف PDF
            </button>
          </div>

          {quizId ? <input type="hidden" name="id" value={quizId} /> : null}
          <input type="hidden" name="questionsPayload" value={payload} />
          <input type="hidden" name="classId" value={defaultClassId || defaultValues?.classId || ""} />
          <input type="hidden" name="classIds" value={assignToAll ? "" : selectedClassIds.join(",")} />
          <input type="hidden" name="isPdf" value={mode === "PDF" ? "true" : "false"} />

          <Field
            name="title"
            label="اسم الاختبار"
            defaultValue={defaultValues?.title || ""}
          />
          
          <SelectField
            name="subject"
            label="المادة"
            defaultValue={defaultValues?.subject || ""}
            options={subjectOptions}
          />
          
          <SelectField
            name="stage"
            label="المرحلة"
            defaultValue={defaultValues?.stage || ""}
            options={stageOptions}
          />
          
          <SelectField
            name="grade"
            label="الصف الدراسي"
            defaultValue={defaultValues?.grade || ""}
            options={gradeOptions}
          />
          
          <SelectField
            name="semester"
            label="الفصل الدراسي"
            defaultValue={defaultValues?.semester || ""}
            options={semesterOptions}
          />

          {mode === "PDF" ? (
            <PdfUploadArea
              existingPdfUrl={defaultValues?.pdfUrl}
              existingPdfName={defaultValues?.pdfName}
            />
          ) : null}

          {canControlStatus ? (
            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-semibold text-zinc-700"
                htmlFor="status"
              >
                الحالة
              </label>
              <select
                id="status"
                name="status"
                defaultValue={defaultValues?.status || "DRAFT"}
                className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
              >
                <option value="DRAFT">مسودة</option>
                <option value="PUBLISHED">منشور</option>
                <option value="ARCHIVED">مؤرشف</option>
              </select>
            </div>
          ) : (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
              يمكنك تعديل الاختبار مباشرة، لكن نشر اختبار جديد يتم من خلال
              المدير.
              <input type="hidden" name="status" value="DRAFT" />
            </div>
          )}

          {allClasses.length > 0 ? (
            <div className="flex flex-col gap-2 transition-all duration-300">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-zinc-700">
                  الصلاحية والرؤية
                </label>
                <label className="flex items-center gap-2 text-sm text-zinc-600 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    name="assignToAllClasses"
                    value="true"
                    checked={assignToAll}
                    onChange={(e) => setAssignToAll(e.target.checked)}
                    className="rounded border-zinc-300 text-sky-600 focus:ring-sky-500 w-4 h-4"
                  />
                  متاح لجميع الفصول
                </label>
              </div>

              {!assignToAll ? (
                <>
                  <p className="text-xs text-zinc-500">
                    اختر الفصول التي يمكنها رؤية الاختبار:
                  </p>
                  <Popover.Root open={classDropdownOpen} onOpenChange={setClassDropdownOpen}>
                <Popover.Trigger asChild>
                  <button
                    type="button"
                    className="flex items-center justify-between rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50"
                  >
                    <span>
                      {selectedClassIds.length > 0
                        ? `${selectedClassIds.length} فصل محدد`
                        : "اختر الفصول..."}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {classDropdownOpen ? "▲" : "▼"}
                    </span>
                  </button>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Content
                    align="start"
                    sideOffset={4}
                    className="z-50 max-h-48 w-[var(--radix-popover-trigger-width)] min-w-[200px] overflow-y-auto rounded-lg border border-zinc-200 bg-white p-2 space-y-1 shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2"
                  >
                    {allClasses.map((cls) => (
                      <label
                        key={cls.id}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
                      >
                        <Checkbox.Root
                          checked={selectedClassIds.includes(cls.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedClassIds((prev) => [...prev, cls.id]);
                            } else {
                              setSelectedClassIds((prev) =>
                                prev.filter((id) => id !== cls.id),
                              );
                            }
                          }}
                          className="flex h-4 w-4 items-center justify-center rounded border border-zinc-300 bg-white data-[state=checked]:border-sky-600 data-[state=checked]:bg-sky-600"
                        >
                          <Checkbox.Indicator>
                            <svg
                              className="h-3 w-3 text-white"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={3}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </Checkbox.Indicator>
                        </Checkbox.Root>
                        {cls.name}
                      </label>
                    ))}
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
              {selectedClassIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {selectedClassIds.map((cid) => {
                    const cls = allClasses.find((c) => c.id === cid);
                    return cls ? (
                      <span
                        key={cid}
                        className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700"
                      >
                        {cls.name}
                        <button
                          type="button"
                          className="text-sky-400 hover:text-sky-700"
                          onClick={() =>
                            setSelectedClassIds((prev) =>
                              prev.filter((id) => id !== cid),
                            )
                          }
                        >
                          ×
                        </button>
                      </span>
                    ) : null;
                  })}
                </div>
              ) : null}
              </>
              ) : null}
            </div>
          ) : null}

          {mode === "MANUAL" ? (
            <section className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-zinc-900">
                أسئلة الاختبار
              </h2>
              <button
                type="button"
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-white"
                onClick={() => {
                  setQuestions((prev) => [...prev, createQuestionItem()]);
                }}
              >
                إضافة سؤال
              </button>
            </div>

            <div className="space-y-3">
              {questions.map((question, index) => (
                <article
                  key={question.clientId}
                  className="space-y-3 rounded-lg border border-zinc-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-zinc-800">
                      السؤال {index + 1}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                        disabled={index === 0}
                        onClick={() => {
                          setQuestions((prev) => {
                            if (index === 0) return prev;
                            const copy = [...prev];
                            [copy[index - 1], copy[index]] = [
                              copy[index],
                              copy[index - 1],
                            ];
                            return copy;
                          });
                        }}
                      >
                        أعلى
                      </button>
                      <button
                        type="button"
                        className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                        disabled={index === questions.length - 1}
                        onClick={() => {
                          setQuestions((prev) => {
                            if (index === prev.length - 1) return prev;
                            const copy = [...prev];
                            [copy[index], copy[index + 1]] = [
                              copy[index + 1],
                              copy[index],
                            ];
                            return copy;
                          });
                        }}
                      >
                        أسفل
                      </button>
                      <button
                        type="button"
                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                        disabled={questions.length <= 1}
                        onClick={() => {
                          setQuestions((prev) =>
                            prev.filter((_, i) => i !== index),
                          );
                        }}
                      >
                        حذف
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={question.body}
                    onChange={(event) => {
                      const value = event.target.value;
                      setQuestions((prev) => {
                        const copy = [...prev];
                        copy[index] = {
                          ...copy[index],
                          body: value,
                        };
                        return copy;
                      });
                    }}
                    rows={2}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                    placeholder="اكتب نص السؤال"
                  />

                  <div className="space-y-2 rounded-lg border border-dashed border-zinc-200 p-3">
                    <div className="space-y-1">
                      <label className="text-sm font-semibold text-zinc-700">
                        صورة السؤال (اختياري)
                      </label>
                      <input
                        type="file"
                        name={`questionImage-${question.clientId}`}
                        accept="image/png,image/jpeg,image/webp"
                        className="block w-full text-sm text-zinc-700 file:ml-3 file:rounded-lg file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-zinc-800"
                      />
                      <p className="text-xs text-zinc-500">
                        الصيغ المسموحة: PNG, JPG, JPEG, WEBP بحد أقصى 5MB.
                      </p>
                    </div>

                    {question.imagePath ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-zinc-600">
                            الصورة الحالية
                          </p>
                          <button
                            type="button"
                            className="rounded-md border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                            onClick={() => {
                              setQuestions((prev) => {
                                const copy = [...prev];
                                copy[index] = {
                                  ...copy[index],
                                  imagePath: null,
                                };
                                return copy;
                              });
                            }}
                          >
                            إزالة الصورة
                          </button>
                        </div>
                        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 p-2">
                          <Image
                            src={question.imagePath}
                            alt={`صورة السؤال ${index + 1}`}
                            width={320}
                            height={180}
                            className="h-auto max-h-48 w-auto rounded-md object-contain"
                          />
                        </div>
                        <p className="text-xs text-zinc-500">
                          ارفع صورة جديدة فقط إذا أردت استبدال الصورة الحالية.
                        </p>
                      </div>
                    ) : question.initialImagePath ? (
                      <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <p className="text-xs font-semibold text-amber-800">
                          سيتم حذف الصورة الحالية عند حفظ التعديلات.
                        </p>
                        <button
                          type="button"
                          className="rounded-md border border-amber-300 px-2 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                          onClick={() => {
                            setQuestions((prev) => {
                              const copy = [...prev];
                              copy[index] = {
                                ...copy[index],
                                imagePath: copy[index].initialImagePath,
                              };
                              return copy;
                            });
                          }}
                        >
                          التراجع عن الحذف
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    {question.options.map((option, optionIndex) => (
                      <div
                        key={`question-${index}-option-${optionIndex}`}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="radio"
                          name={`question-${index}-correct`}
                          checked={question.correctIndex === optionIndex}
                          onChange={() => {
                            setQuestions((prev) => {
                              const copy = [...prev];
                              copy[index] = {
                                ...copy[index],
                                correctIndex: optionIndex,
                              };
                              return copy;
                            });
                          }}
                        />
                        <input
                          value={option}
                          onChange={(event) => {
                            const value = event.target.value;
                            setQuestions((prev) => {
                              const copy = [...prev];
                              const optionsCopy = [...copy[index].options];
                              optionsCopy[optionIndex] = value;
                              copy[index] = {
                                ...copy[index],
                                options: optionsCopy,
                              };
                              return copy;
                            });
                          }}
                          className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
                          placeholder={`الخيار ${optionIndex + 1}`}
                        />
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
          ) : null}

          <div className="flex flex-wrap gap-3 pt-2">
            <SubmitButton label={submitLabel} />
            <Link
              href="/dashboard/quizzes"
              className="inline-flex h-11 items-center rounded-lg border border-zinc-300 px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              إلغاء
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

type FieldProps = {
  name: string;
  label: string;
  defaultValue: string;
  required?: boolean;
  placeholder?: string;
};

function Field({
  name,
  label,
  defaultValue,
  required = true,
  placeholder,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-zinc-700" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        required={required}
        placeholder={placeholder}
      />
    </div>
  );
}

type SelectFieldProps = {
  name: string;
  label: string;
  defaultValue: string;
  options: string[];
};

function SelectField({ name, label, defaultValue, options }: SelectFieldProps) {
  const hasOptions = options.length > 0;

  return (
    <div className="flex flex-col gap-2 transition-all duration-300 hover:translate-x-1">
      <label className="text-sm font-semibold text-zinc-700" htmlFor={name}>
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
        required
      >
        <option value="" disabled>
          {hasOptions ? `اختر ${label}` : `أضف ${label} أولاً`}
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {name === "grade" ? formatGradeName(option) : option}
          </option>
        ))}
      </select>
    </div>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 rounded-lg bg-accennt px-4 text-sm font-semibold text-white hover:bg-accennt/90 disabled:opacity-50"
    >
      {pending ? "جاري الحفظ..." : label}
    </button>
  );
}

function PdfUploadArea({
  existingPdfUrl,
  existingPdfName,
}: {
  existingPdfUrl?: string | null;
  existingPdfName?: string | null;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    setError(null);
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("يرجى رفع ملف PDF فقط.");
      return;
    }
    if (f.size > 25 * 1024 * 1024) {
      setError("حجم الملف كبير جداً. الحد الأقصى 25MB.");
      return;
    }
    setFile(f);
    setDeleted(false);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const hasExisting = existingPdfUrl && !deleted;

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-zinc-700">ملف PDF (اختياري)</label>
      
      {deleted && <input type="hidden" name="deletePdf" value="true" />}
      {existingPdfUrl && !deleted && <input type="hidden" name="existingPdfUrl" value={existingPdfUrl} />}
      <input 
        type="file" 
        name="pdfFile" 
        accept="application/pdf" 
        className="hidden" 
        ref={inputRef} 
        onChange={(e) => {
          if (e.target.files?.[0]) handleFile(e.target.files[0]);
        }} 
      />

      {file || hasExisting ? (
        <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <FileText className="h-8 w-8 flex-shrink-0 text-red-500" />
            <div className="flex flex-col overflow-hidden">
              <span className="truncate text-sm font-medium text-zinc-900" dir="ltr">
                {file ? file.name : existingPdfName || "ملف مرفق"}
              </span>
              <span className="text-xs text-zinc-500">
                {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "مرفوع مسبقاً"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!file && existingPdfUrl && (
              <>
                <a href={existingPdfUrl} target="_blank" rel="noopener noreferrer" title="عرض" className="p-2 text-zinc-500 hover:text-sky-600">
                  <Eye className="h-4 w-4" />
                </a>
                <a href={existingPdfUrl} download title="تحميل" className="p-2 text-zinc-500 hover:text-sky-600">
                  <Download className="h-4 w-4" />
                </a>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setDeleted(true);
                if (inputRef.current) inputRef.current.value = "";
              }}
              className="p-2 text-zinc-500 hover:text-red-600"
              title="حذف"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors ${
            isDragging ? "border-sky-500 bg-sky-50" : "border-zinc-300 bg-zinc-50 hover:bg-zinc-100"
          }`}
        >
          <UploadCloud className="mb-2 h-8 w-8 text-zinc-400" />
          <p className="text-sm font-medium text-zinc-700">اضغط أو اسحب ملف PDF هنا</p>
          <p className="mt-1 text-xs text-zinc-500">الحد الأقصى 25MB</p>
        </div>
      )}
      
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
