import { cn } from "@/lib/utils";
import type { ProviderStatus } from "@/lib/intelligence/types";

export function ProviderBadge({
  label,
  status,
  className,
}: {
  label: string;
  status: ProviderStatus | string;
  className?: string;
}) {
  const tone =
    status === "available"
      ? "border-emerald-500/40 text-emerald-300"
      : status === "degraded" || status === "unconfigured"
        ? "border-amber-500/40 text-amber-100"
        : status === "error" || status === "disabled"
          ? "border-destructive/40 text-destructive"
          : "border-border/60 text-muted-foreground";

  return (
    <span className={cn("eclipse-chip", tone, className)}>
      {label}
      <span className="opacity-70"> · {status}</span>
    </span>
  );
}
