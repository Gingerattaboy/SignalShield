import { cn } from '../../lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-lg bg-zinc-200/80 dark:bg-[#18181B]',
        className
      )}
    />
  );
}

export function ResearchSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading research findings">
      <div className="rounded-2xl border border-zinc-200 dark:border-[#27272A] bg-white dark:bg-[#111113] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-5 w-64" />
          </div>
          <Skeleton className="h-9 w-20" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-[#27272A] bg-white dark:bg-[#111113] p-5 space-y-3">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-[#27272A] bg-white dark:bg-[#111113] p-5 space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
}
