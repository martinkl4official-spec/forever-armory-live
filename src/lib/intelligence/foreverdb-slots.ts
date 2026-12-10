import { SLOT_LABELS, type SlotType } from "@/lib/wow-types";

export function classToBisPrefix(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

export function heroToBisSpecId(className: string, spec: string | null | undefined) {
  const classSlug = classToBisPrefix(className);
  const specSlug = spec ? classToBisPrefix(spec) : "";
  if (!classSlug || !specSlug) return null;
  return `${classSlug}-${specSlug}`;
}
export const FOREVERDB_SLOTS = {
  head: "HEAD",
  neck: "NECK",
  shoulder: "SHOULDER",
  back: "BACK",
  chest: "CHEST",
  wrist: "WRIST",
  hands: "HANDS",
  waist: "WAIST",
  legs: "LEGS",
  feet: "FEET",
  finger1: "FINGER_1",
  finger2: "FINGER_2",
  trinket1: "TRINKET_1",
  trinket2: "TRINKET_2",
  main: "MAIN_HAND",
  off: "OFF_HAND",
  ranged: "RANGED",
} as const satisfies Record<string, SlotType>;

export function getForeverDbSlot(slot: string): SlotType | undefined {
  return Object.hasOwn(FOREVERDB_SLOTS, slot)
    ? FOREVERDB_SLOTS[slot as keyof typeof FOREVERDB_SLOTS]
    : undefined;
}

export function foreverDbSlotLabel(slot: string) {
  const type = getForeverDbSlot(slot);
  if (!type) return slot;
  const label = SLOT_LABELS[type];
  return type.startsWith("FINGER_") || type.startsWith("TRINKET_")
    ? `${label} ${type.slice(-1)}`
    : label;
}
