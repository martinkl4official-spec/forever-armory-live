import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

export function HeroAvatar({
  url,
  faction,
  name,
  size = "md",
  className,
}: {
  url?: string | null;
  faction?: "HORDE" | "ALLIANCE" | "NEUTRAL" | null;
  name?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dim = size === "sm" ? "size-8" : size === "lg" ? "size-16" : "size-11";
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-background/70",
        dim,
        faction === "HORDE" && "border-destructive/40",
        faction === "ALLIANCE" && "border-accent/40",
        !faction || faction === "NEUTRAL" ? "border-border/60" : null,
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover object-top" draggable={false} />
      ) : name ? (
        <span className="text-xs font-bold text-primary">{name.slice(0, 1).toUpperCase()}</span>
      ) : (
        <Sparkles className="size-3.5 text-primary" aria-hidden />
      )}
    </span>
  );
}
