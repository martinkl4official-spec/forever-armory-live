import { cn } from "@/lib/utils";

export function PulseDot({
  active = true,
  className,
}: {
  active?: boolean;
  className?: string;
}) {
  if (!active) return null;
  return <span className={cn("eclipse-pulse-dot", className)} aria-hidden />;
}
