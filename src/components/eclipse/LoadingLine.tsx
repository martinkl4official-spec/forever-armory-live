import { cn } from "@/lib/utils";

export function LoadingLine({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2 rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-sm text-muted-foreground",
        className,
      )}
    >
      <span className="eclipse-pulse-dot" aria-hidden />
      {label}
    </div>
  );
}
