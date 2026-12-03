import { useState, type CSSProperties } from "react";
import { Shield } from "lucide-react";

import { cn } from "@/lib/utils";
import type { EquippedItem, Quality } from "@/lib/wow-types";

const QUALITY_TEXT: Record<Quality, string> = {
  POOR: "text-quality-poor",
  COMMON: "text-quality-common",
  UNCOMMON: "text-quality-uncommon",
  RARE: "text-quality-rare",
  EPIC: "text-quality-epic",
  LEGENDARY: "text-quality-legendary",
  ARTIFACT: "text-quality-legendary",
  HEIRLOOM: "text-quality-rare",
};
const QUALITY_RING: Record<Quality, string> = {
  POOR: "ring-quality-poor/60",
  COMMON: "ring-quality-common/50",
  UNCOMMON: "ring-quality-uncommon/70",
  RARE: "ring-quality-rare/70",
  EPIC: "ring-quality-epic/70",
  LEGENDARY: "ring-quality-legendary/80",
  ARTIFACT: "ring-quality-legendary/80",
  HEIRLOOM: "ring-quality-rare/70",
};
const QUALITY_GLOW: Record<Quality, string> = {
  POOR: "",
  COMMON: "",
  UNCOMMON: "group-hover:shadow-[0_0_24px_-6px_var(--quality-uncommon)]",
  RARE: "group-hover:shadow-[0_0_24px_-6px_var(--quality-rare)]",
  EPIC: "group-hover:shadow-[0_0_24px_-6px_var(--quality-epic)]",
  LEGENDARY:
    "shadow-[0_0_20px_-8px_var(--quality-legendary)] group-hover:shadow-[0_0_30px_-4px_var(--quality-legendary)]",
  ARTIFACT: "",
  HEIRLOOM: "",
};

const QUALITY_CSS: Record<Quality, string> = {
  POOR: "var(--quality-poor)",
  COMMON: "var(--quality-common)",
  UNCOMMON: "var(--quality-uncommon)",
  RARE: "var(--quality-rare)",
  EPIC: "var(--quality-epic)",
  LEGENDARY: "var(--quality-legendary)",
  ARTIFACT: "var(--quality-legendary)",
  HEIRLOOM: "var(--quality-rare)",
};

/** Blizzard-style square slot (icon + quality border). Used in the paperdoll columns. */
export function SlotIcon({
  item,
  slotLabel,
  selected = false,
  delay = 0,
  onSelect,
}: {
  item?: EquippedItem | undefined;
  slotLabel: string;
  selected?: boolean;
  delay?: number;
  onSelect?: () => void;
}) {
  const [iconFailed, setIconFailed] = useState(false);
  const quality = item?.quality ?? "POOR";
  const label = item ? `${slotLabel}: ${item.name}` : `${slotLabel}: empty`;

  return (
    <button
      type="button"
      title={
        item
          ? [item.name, item.itemLevel ? `ilvl ${item.itemLevel}` : null, ...item.stats]
              .filter(Boolean)
              .join("\n")
          : label
      }
      aria-label={label}
      aria-pressed={selected}
      onClick={onSelect}
      data-selected={selected ? "true" : "false"}
      style={
        {
          animationDelay: `${delay}ms`,
          ["--quality-ring" as string]: item ? QUALITY_CSS[quality] : "var(--primary)",
        } as CSSProperties
      }
      className={cn(
        "slot-ascended pressable group grid size-[clamp(1.75rem,4dvh,2.65rem)] shrink-0 place-items-center rounded-lg border border-transparent bg-background/55 p-0.5",
        selected
          ? "bg-primary/10"
          : "hover:border-border hover:bg-surface-raised",
      )}
    >
      <span
        className={cn(
          "relative block size-full overflow-hidden rounded-md bg-background ring-1",
          item ? QUALITY_RING[quality] : "ring-border/55",
          item && QUALITY_GLOW[quality],
        )}
      >
        {item?.iconUrl && !iconFailed ? (
          <img
            src={item.iconUrl}
            alt=""
            loading="lazy"
            onError={() => setIconFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          <span className="flex size-full items-center justify-center bg-background/40">
            <Shield
              className={cn(
                "size-4 sm:size-5",
                item ? QUALITY_TEXT[quality] : "text-muted-foreground/35",
              )}
              aria-hidden
            />
          </span>
        )}
        {item?.itemLevel != null && (
          <span className="pointer-events-none absolute bottom-0 right-0 rounded-tl bg-black/75 px-0.5 text-[8px] font-semibold leading-tight text-foreground/90 sm:text-[9px]">
            {item.itemLevel}
          </span>
        )}
      </span>
    </button>
  );
}

/** Expanded item row — used under the paperdoll when a slot is selected. */
export function ItemCard({
  item,
  slotLabel,
  align = "left",
  delay = 0,
  compact = false,
}: {
  item?: EquippedItem | undefined;
  slotLabel: string;
  align?: "left" | "right";
  delay?: number;
  compact?: boolean;
}) {
  const [iconFailed, setIconFailed] = useState(false);

  if (!item) {
    return (
      <div
        className={cn(
          "flex items-center border border-dashed border-border/60 bg-surface/40",
          compact ? "gap-2 rounded-xl p-1.5" : "gap-3 rounded-2xl p-2.5",
          align === "right" && "flex-row-reverse text-right",
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center bg-background/60",
            compact ? "size-8 rounded-lg" : "size-12 rounded-xl",
          )}
        >
          <Shield
            className={cn("text-muted-foreground/40", compact ? "size-4" : "size-5")}
            aria-hidden
          />
        </div>
        <div className="min-w-0">
          <p
            className={cn(
              "uppercase tracking-[0.14em] text-muted-foreground/70",
              compact ? "text-[9px]" : "text-[11px]",
            )}
          >
            {slotLabel}
          </p>
          <p className={cn("text-muted-foreground/50", compact ? "text-xs" : "text-sm")}>Empty</p>
        </div>
      </div>
    );
  }

  return (
    <div
      title={[item.name, ...item.stats].join("\n")}
      className={cn(
        "panel-ascended group flex items-center",
        compact
          ? "gap-2 rounded-xl p-1.5"
          : "gap-3 rounded-2xl p-2.5 hover:-translate-y-0.5 hover:shadow-float",
        align === "right" && "flex-row-reverse text-right",
      )}
      style={
        {
          animationDelay: `${delay}ms`,
          ["--quality-ring" as string]: QUALITY_CSS[item.quality],
        } as CSSProperties
      }
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-background ring-2 transition-shadow",
          compact ? "size-8 rounded-lg" : "size-12 rounded-xl",
          QUALITY_RING[item.quality],
          QUALITY_GLOW[item.quality],
        )}
      >
        {item.iconUrl && !iconFailed ? (
          <img
            src={item.iconUrl}
            alt=""
            loading="lazy"
            onError={() => setIconFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Shield
              className={cn(QUALITY_TEXT[item.quality], compact ? "size-4" : "size-5")}
              aria-hidden
            />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "uppercase tracking-[0.14em] text-muted-foreground",
            compact ? "text-[9px]" : "text-[11px]",
          )}
        >
          {slotLabel}
          {item.itemLevel ? (
            <span className="text-muted-foreground/60"> · ilvl {item.itemLevel}</span>
          ) : null}
        </p>
        <p
          className={cn(
            "truncate font-semibold",
            QUALITY_TEXT[item.quality],
            compact ? "text-xs" : "text-sm",
          )}
        >
          {item.name}
        </p>
        {!compact && item.stats.length > 0 && (
          <p className="truncate text-xs text-muted-foreground/80">
            {item.stats.slice(0, 2).join(" · ")}
          </p>
        )}
        {compact && item.stats.length > 0 && (
          <p className="truncate text-[10px] text-muted-foreground/80">
            {item.stats.slice(0, 2).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}
