"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";

type Item = {
  id: number;
  name: string;
};

type TaxonomyCardProps = {
  title: string;
  items: Item[];
  formAction?: (formData: FormData) => Promise<void>;
  deleteAction?: (formData: FormData) => Promise<void>;
  placeholder?: string;
  emptyLabel: string;
  buttonLabel?: string;
  isStatic?: boolean;
};

export function TaxonomyCard({
  title,
  items,
  formAction,
  deleteAction,
  placeholder,
  emptyLabel,
  buttonLabel,
  isStatic = false,
}: TaxonomyCardProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm space-y-4 animate-in fade-in zoom-in-95 duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-zinc-900">{title}</h2>
        {isStatic && (
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-600 border border-zinc-200">
            بيانات ثابتة
          </span>
        )}
      </div>

      {!isStatic && formAction && (
        <form action={formAction} className="space-y-2">
          <input
            name="name"
            placeholder={placeholder}
            className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm"
            required
          />
          {buttonLabel && <AddButton label={buttonLabel} />}
        </form>
      )}

      <div className="max-h-72 overflow-y-auto rounded-lg border border-zinc-200 p-3">
        {items.length ? (
          <ul className="space-y-1.5 text-sm text-zinc-700">
            {items.map((item) => (
              <li
                key={item.id}
                className="group flex items-center justify-between rounded-md bg-zinc-50 px-2 py-1.5 transition-colors hover:bg-zinc-100"
              >
                <span>{item.name}</span>
                {!isStatic && deleteAction && (
                  <form action={deleteAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <DeleteButton />
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-500">{emptyLabel}</p>
        )}
      </div>
    </section>
  );
}

function AddButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      className="h-10 w-full bg-zinc-900 text-white hover:bg-zinc-800"
      loading={pending}
    >
      {label}
    </Button>
  );
}

function DeleteButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 disabled:opacity-100"
      title="حذف"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin text-red-600" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </button>
  );
}
