import { Skeleton } from "@/components/ui/skeleton";

export default function GlobalLoading() {
  return (
    <div className="w-full min-h-screen p-6 space-y-8 animate-in fade-in duration-500 bg-zinc-50/50">
      {/* Loading Indicator with Typewriter Effect */}
      <div className="flex justify-center pt-8 pb-4">
        <div className="inline-flex flex-col items-center">
          <div className="w-fit">
            <h1 className="animate-typewriter text-xl font-bold text-zinc-900 border-zinc-900 overflow-hidden whitespace-nowrap">
              جاري تحضير المكتبة...
            </h1>
          </div>
          <p className="text-sm text-zinc-500 mt-3 animate-pulse">
            يرجى الانتظار قليلاً بينما نجهز المحتوى
          </p>
        </div>
      </div>

      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>

      {/* Stats/Filter Skeleton */}
      <div className="grid grid-cols-4 md:grid-cols-1 gap-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>

      {/* Main Content Table/Cards Skeleton */}
      <div className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-24" />
        </div>
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}

