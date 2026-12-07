import { cn } from "@/lib/utils";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl border border-border/40 bg-foreground/5",
        className,
      )}
      aria-hidden
    />
  );
}

export function HomeSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      <SkeletonBlock className="h-36 w-full" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
      </div>
      <SkeletonBlock className="h-28 w-full" />
    </div>
  );
}
