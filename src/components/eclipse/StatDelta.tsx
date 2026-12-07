import { cn } from "@/lib/utils";

/** Tiny factual delta chip for compare / journal rows. */
export function StatDelta({
  value,
  className,
}: {
  value: number | null | undefined;
  className?: string;
}) {
  if (value == null || value === 0) {
    return <span className={cn("text-muted-foreground", className)}>—</span>;
  }
  const positive = value > 0;
  return (
    <span
      className={cn(
        "font-mono text-xs font-semibold",
        positive ? "text-emerald-300" : "text-destructive",
        className,
      )}
    >
      {positive ? "+" : ""}
      {value}
    </span>
  );
}
