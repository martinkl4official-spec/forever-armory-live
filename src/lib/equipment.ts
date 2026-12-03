import type { EquippedItem, Quality, SlotType } from "./wow-types";

/** Slots that should not pull character average item level down. */
const ILVL_EXCLUDED_SLOTS: ReadonlySet<SlotType> = new Set(["SHIRT", "TABARD"]);

/**
 * Prefer Blizzard profile item level; if absent, average equipped piece levels
 * (excluding shirt/tabard). Returns undefined when nothing real is available.
 */
export function resolveCharacterItemLevel(
  profileItemLevel: number | null | undefined,
  items: Array<Pick<EquippedItem, "slot" | "itemLevel">>,
): number | undefined {
  if (typeof profileItemLevel === "number" && Number.isFinite(profileItemLevel)) {
    return Math.round(profileItemLevel);
  }
  const levels = items
    .filter((item) => !ILVL_EXCLUDED_SLOTS.has(item.slot) && typeof item.itemLevel === "number")
    .map((item) => item.itemLevel as number);
  if (levels.length === 0) return undefined;
  const avg = levels.reduce((sum, n) => sum + n, 0) / levels.length;
  return Math.round(avg);
}

export function qualityLabel(quality: Quality): string {
  switch (quality) {
    case "POOR":
      return "Poor";
    case "COMMON":
      return "Common";
    case "UNCOMMON":
      return "Uncommon";
    case "RARE":
      return "Rare";
    case "EPIC":
      return "Epic";
    case "LEGENDARY":
      return "Legendary";
    case "ARTIFACT":
      return "Artifact";
    case "HEIRLOOM":
      return "Heirloom";
    default:
      return quality;
  }
}
