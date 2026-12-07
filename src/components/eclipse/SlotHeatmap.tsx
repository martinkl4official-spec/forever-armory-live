import { qualityColor, SLOT_SHORT } from "@/components/intelligence/intel-utils";
import { cn } from "@/lib/utils";
import type { EquippedItem, SlotType } from "@/lib/wow-types";

const GRID: SlotType[][] = [
  ["HEAD", "NECK", "SHOULDER"],
  ["BACK", "CHEST", "WRIST"],
  ["HANDS", "WAIST", "LEGS"],
  ["FEET", "FINGER_1", "FINGER_2"],
  ["TRINKET_1", "TRINKET_2", "MAIN_HAND"],
  ["OFF_HAND", "RANGED"],
];

/** Compact factual equipment occupancy map — empty vs filled, rarity tint when known. */
export function SlotHeatmap({
  bySlot,
  onSelect,
  selectedSlot,
}: {
  bySlot: Map<SlotType, EquippedItem>;
  onSelect?: (item: EquippedItem | null, slot: SlotType) => void;
  selectedSlot?: SlotType | null;
}) {
  return (
    <div className="space-y-1.5" aria-label="Equipment heatmap">
      {GRID.map((row, i) => (
        <div key={i} className="flex flex-wrap gap-1.5">
          {row.map((slot) => {
            const item = bySlot.get(slot);
            const filled = Boolean(item);
            return (
              <button
                key={slot}
                type="button"
                disabled={!onSelect}
                onClick={() => onSelect?.(item ?? null, slot)}
                className={cn(
                  "min-w-[4.75rem] flex-1 rounded-md border px-2 py-1.5 text-left text-[10px] font-semibold uppercase tracking-wide",
                  filled
                    ? "border-transparent text-foreground"
                    : "border-dashed border-border/70 text-muted-foreground",
                  selectedSlot === slot && "ring-2 ring-primary/60",
                )}
                style={
                  filled
                    ? {
                        background: `color-mix(in oklab, ${qualityColor(item!.quality)} 22%, transparent)`,
                        borderColor: `color-mix(in oklab, ${qualityColor(item!.quality)} 55%, transparent)`,
                      }
                    : undefined
                }
                title={item?.name ?? `${SLOT_SHORT[slot] ?? slot} empty`}
              >
                {SLOT_SHORT[slot] ?? slot}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
