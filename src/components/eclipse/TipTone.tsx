import { cn } from "@/lib/utils";

export function TipTone({
  tone,
  className,
}: {
  tone: "info" | "action" | "good";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        tone === "action" && "bg-primary shadow-[0_0_8px_var(--eclipse-glow)]",
        tone === "good" && "bg-emerald-400",
        tone === "info" && "bg-muted-foreground/70",
        className,
      )}
      aria-hidden
    />
  );
}
