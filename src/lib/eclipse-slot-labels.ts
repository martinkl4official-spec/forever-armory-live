import type { SlotType } from "@/lib/wow-types";

export const ECLIPSE_SLOT_LABEL: Partial<Record<SlotType, string>> = {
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

export function slotLabel(slot: SlotType): string {
  return ECLIPSE_SLOT_LABEL[slot] ?? slot;
}
