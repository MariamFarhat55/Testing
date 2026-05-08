export default function DashboardLoading() {
  return (
    <main className="w-full space-y-4 animate-pulse">
      <div className="h-10 w-52 rounded-lg bg-zinc-200" />
      <div className="grid grid-cols-4 gap-3 md:grid-cols-2 sm:grid-cols-1">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 rounded-2xl bg-zinc-100" />
        ))}
      </div>
      <div className="h-40 rounded-2xl bg-zinc-100" />
    </main>
  );
}
