import { cn } from "@/lib/utils";

export function ClassChip({
  className,
  label,
}: {
  className?: string | null;
  label?: string | null;
}) {
  const text = label ?? className;
  if (!text) return null;
  return (
    <span
      className={cn("eclipse-chip")}
      data-class={className?.toLowerCase().replace(/\s+/g, "-")}
    >
      {text}
    </span>
  );
}
