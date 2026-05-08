export default function TeachersLoading() {
  return (
    <main className="w-full space-y-5">
      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="h-8 w-48 animate-pulse rounded-md bg-zinc-200"></div>
        <div className="mt-2 h-4 w-96 animate-pulse rounded-md bg-zinc-100"></div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-4 md:flex-row items-center justify-between p-4 border border-zinc-100 rounded-xl bg-zinc-50/50">
              <div className="flex flex-col gap-2 w-full">
                <div className="h-5 w-32 animate-pulse rounded-md bg-zinc-200"></div>
                <div className="h-4 w-48 animate-pulse rounded-md bg-zinc-100"></div>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <div className="h-9 w-24 animate-pulse rounded-lg bg-emerald-100"></div>
                <div className="h-9 w-24 animate-pulse rounded-lg bg-red-100"></div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
