import { cn } from "@/lib/utils";

type PresenceItem = {
  id: string;
  label: string;
  tone?: "neutral" | "hot" | "good";
};

/** Compact status chips for Social / Home pulse rows. */
export function PresenceStrip({
  items,
  className,
}: {
  items: PresenceItem[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <div className={cn("eclipse-chip-row", className)} role="list">
      {items.map((item) => (
        <span
          key={item.id}
          role="listitem"
          className={cn(
            "eclipse-chip",
            item.tone === "hot" && "border-primary/50 text-primary",
            item.tone === "good" && "border-emerald-500/40 text-emerald-300",
          )}
        >
          {item.label}
        </span>
      ))}
    </div>
  );
}
