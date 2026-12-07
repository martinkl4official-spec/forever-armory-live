import type { EquippedItem, SlotType } from "@/lib/wow-types";

const CORE: SlotType[] = [
  "HEAD",
  "NECK",
  "SHOULDER",
  "BACK",
  "CHEST",
  "WRIST",
  "HANDS",
  "WAIST",
  "LEGS",
  "FEET",
  "FINGER_1",
  "FINGER_2",
  "TRINKET_1",
  "TRINKET_2",
  "MAIN_HAND",
  "OFF_HAND",
  "RANGED",
];

const LABEL: Partial<Record<SlotType, string>> = {
  HEAD: "Head",
  NECK: "Neck",
  SHOULDER: "Shoulder",
  BACK: "Back",
  CHEST: "Chest",
  WRIST: "Wrist",
  HANDS: "Hands",
  WAIST: "Waist",
  LEGS: "Legs",
  FEET: "Feet",
  FINGER_1: "Finger 1",
  FINGER_2: "Finger 2",
  TRINKET_1: "Trinket 1",
  TRINKET_2: "Trinket 2",
  MAIN_HAND: "Main hand",
  OFF_HAND: "Off hand",
  RANGED: "Ranged",
};

/** Lists empty core slots from verified equipped items — never invents loot. */
export function EquipmentGaps({ items }: { items: EquippedItem[] }) {
  const filled = new Set(items.map((i) => i.slot));
  const gaps = CORE.filter((slot) => !filled.has(slot));
  if (gaps.length === 0) return null;

  return (
    <section className="eclipse-panel mx-1 space-y-2" data-print-hide>
      <p className="eclipse-kicker">Empty core slots</p>
      <p className="text-xs text-muted-foreground">
        {gaps.length} verified empty slot{gaps.length === 1 ? "" : "s"} on this Forever sheet.
      </p>
      <div className="eclipse-chip-row">
        {gaps.map((slot) => (
          <span key={slot} className="eclipse-chip">
            {LABEL[slot] ?? slot}
          </span>
        ))}
      </div>
    </section>
  );
}
