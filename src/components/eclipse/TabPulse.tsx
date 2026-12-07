import { cn } from "@/lib/utils";

/** Tiny attention pulse for tab labels with pending work. */
export function TabPulse({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "ml-1 inline-flex min-w-4 items-center justify-center rounded-full bg-primary/20 px-1 text-[10px] font-bold text-primary",
        className,
      )}
      aria-label={`${count} items`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
