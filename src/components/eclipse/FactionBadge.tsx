import { cn } from "@/lib/utils";

export function FactionBadge({
  faction,
  className,
}: {
  faction: string | null | undefined;
  className?: string;
}) {
  const label =
    faction === "HORDE" ? "Horde" : faction === "ALLIANCE" ? "Alliance" : "Neutral";
  return (
    <span
      className={cn(
        "rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        faction === "HORDE" && "bg-destructive/20 text-destructive",
        faction === "ALLIANCE" && "bg-accent/20 text-accent",
        (!faction || faction === "NEUTRAL") && "bg-muted text-muted-foreground",
        className,
      )}
    >
      {label}
    </span>
  );
}
