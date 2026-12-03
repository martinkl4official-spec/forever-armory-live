import { useSyncExternalStore } from "react";

import type { ForeverClassSlug, IntelActivity } from "@/lib/intelligence/types";
import { zamIconUrl } from "@/lib/intelligence/types";
import type { Quality, SlotType } from "@/lib/wow-types";

export const CLASS_LABEL: Record<ForeverClassSlug, string> = {
  warrior: "Warrior",
  paladin: "Paladin",
  hunter: "Hunter",
  rogue: "Rogue",
  priest: "Priest",
  shaman: "Shaman",
  mage: "Mage",
  warlock: "Warlock",
  druid: "Druid",
};

/** Official class crest icons (56px originals on zamimg). */
export function classIconUrl(slug: ForeverClassSlug): string {
  return zamIconUrl(`classicon_${slug}`, "large");
}

export const ACTIVITY_LABEL: Record<IntelActivity, string> = {
  leveling: "Leveling",
  pve: "PvE",
  pvp: "PvP",
  custom: "Custom",
};

export const ACTIVITIES: IntelActivity[] = ["leveling", "pve", "pvp", "custom"];

export const QUALITY_VAR: Record<string, string> = {
  POOR: "var(--quality-poor)",
  COMMON: "var(--quality-common)",
  UNCOMMON: "var(--quality-uncommon)",
  RARE: "var(--quality-rare)",
  EPIC: "var(--quality-epic)",
  LEGENDARY: "var(--quality-legendary)",
  ARTIFACT: "var(--quality-legendary)",
  HEIRLOOM: "var(--quality-legendary)",
};

export const QUALITY_ORDER: Quality[] = ["POOR", "COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY"];

export function qualityColor(q: string | null | undefined): string {
  return QUALITY_VAR[q ?? "COMMON"] ?? "var(--quality-common)";
}

export const SLOT_GROUPS: { id: string; label: string; slots: SlotType[] }[] = [
  {
    id: "armor",
    label: "Armor",
    slots: ["HEAD", "SHOULDER", "BACK", "CHEST", "WRIST", "HANDS", "WAIST", "LEGS", "FEET"],
  },
  { id: "jewelry", label: "Jewelry", slots: ["NECK", "FINGER_1", "FINGER_2", "TRINKET_1", "TRINKET_2"] },
  { id: "weapons", label: "Weapons", slots: ["MAIN_HAND", "OFF_HAND", "RANGED"] },
];

export const CORE_SLOTS: SlotType[] = SLOT_GROUPS.flatMap((g) => g.slots);

export const SLOT_SHORT: Record<string, string> = {
  HEAD: "Head",
  NECK: "Neck",
  SHOULDER: "Shoulder",
  BACK: "Back",
  CHEST: "Chest",
  SHIRT: "Shirt",
  TABARD: "Tabard",
  WRIST: "Wrist",
  HANDS: "Hands",
  WAIST: "Waist",
  LEGS: "Legs",
  FEET: "Feet",
  FINGER_1: "Ring 1",
  FINGER_2: "Ring 2",
  TRINKET_1: "Trinket 1",
  TRINKET_2: "Trinket 2",
  MAIN_HAND: "Main hand",
  OFF_HAND: "Off hand",
  RANGED: "Ranged",
};

function subscribeMedia(query: string) {
  return (cb: () => void) => {
    const mql = window.matchMedia(query);
    mql.addEventListener("change", cb);
    return () => mql.removeEventListener("change", cb);
  };
}

/** SSR-safe media query (false on the server). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} d ago`;
  return formatShortDate(iso);
}

/** Parse "+12 Agility" / "5 Armor" style lines into a stat → value map (factual, no weighting). */
export function parseStatLines(lines: string[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of lines) {
    const m = /^([+-]?\d+(?:\.\d+)?)\s+(.+)$/.exec(line.trim());
    if (!m) continue;
    const name = m[2]!.trim();
    out.set(name, (out.get(name) ?? 0) + Number(m[1]));
  }
  return out;
}
