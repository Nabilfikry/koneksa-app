import { Skeleton } from "@/components/ui/skeleton";

/**
 * Kerangka halaman yang tampil seketika saat berpindah rute (`loading.tsx`).
 * Bentuknya mengikuti tata letak umum halaman (header + konten) agar tidak terjadi
 * lompatan layout saat data tiba.
 */
export function PageSkeleton({ variant = "list" }: { variant?: "list" | "dashboard" | "detail" }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat halaman…</span>
      <Skeleton className="h-[104px] rounded-xl bg-lightprimary" />
      {variant === "dashboard" ? (
        <>
          <div className="grid gap-6 xl:grid-cols-[1.25fr_2fr]">
            <Skeleton className="h-44 rounded-xl" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-xl" />
              ))}
            </div>
          </div>
          <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </>
      ) : variant === "detail" ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-6">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-24 rounded-full" />
            ))}
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      )}
    </div>
  );
}
