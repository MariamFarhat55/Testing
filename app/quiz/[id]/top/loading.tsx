import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="min-h-[70vh] space-y-5 rounded-3xl bg-gradient-to-b from-slate-50 via-zinc-50 to-zinc-100 p-3 sm:p-5">
      <section className="mx-auto w-full max-w-4xl rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="mt-3 h-5 w-72 max-w-full" />
        <div className="mt-4 flex flex-wrap gap-2">
          <Skeleton className="h-8 w-36 rounded-full" />
          <Skeleton className="h-8 w-40 rounded-full" />
          <Skeleton className="h-8 w-44 rounded-full" />
        </div>
        <Skeleton className="mt-5 h-10 w-36" />
      </section>

      <section className="mx-auto w-full max-w-4xl rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
        <Skeleton className="h-7 w-32" />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="mt-4 h-56 rounded-xl" />
      </section>

      <section className="mx-auto w-full max-w-4xl rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="mt-4 h-40 rounded-xl" />
      </section>
    </main>
  );
}
