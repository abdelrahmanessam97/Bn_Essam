import { Skeleton } from "@/components/ui/skeleton";

function HeaderSkeleton({ withButton = true }: { withButton?: boolean }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-4 w-72 max-w-[80vw]" />
      </div>
      {withButton ? <Skeleton className="h-10 w-32 rounded-lg" /> : null}
    </div>
  );
}

export function StudioPageSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid min-w-0 gap-5">
      <span className="sr-only">Loading section…</span>
      <HeaderSkeleton />
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-1.5 h-3.5 w-56" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ResumeRowSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex items-center justify-between gap-3">
      <span className="sr-only">Loading résumé…</span>
      <div className="space-y-2">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
    </div>
  );
}

export function MediaGridSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <span className="sr-only">Loading media…</span>
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="space-y-2.5 rounded-xl border border-border bg-background/60 p-2.5"
        >
          <Skeleton className="aspect-video w-full rounded-lg" />
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
