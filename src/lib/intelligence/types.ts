/** Intelligence V4 shared types — provenance-first. */

export type IntelActivity = "leveling" | "pve" | "pvp" | "custom";

export type IntelConfidence =
  | "verified"
  | "user"
  | "editorial"
  | "simulated"
  | "incomplete"
  | "unavailable";

export type IntelSourceId = "blizzard" | "talentsforever" | "wowhead" | "foreverdb" | "user";

export interface IntelProvenance {
  source: IntelSourceId;
  sourceUrl?: string | undefined;
  license: string;
  gameBuild?: string | undefined;
  retrievedAt: string;
  confidence: IntelConfidence;
  attributionHtml?: string | undefined;
}

export type ProviderStatus = "available" | "unconfigured" | "degraded" | "disabled" | "error";

export interface ProviderCapabilityReport {
  id: IntelSourceId;
  label: string;
  status: ProviderStatus;
  capabilities: string[];
  detail?: string | undefined;
  attributionHtml?: string | undefined;
}

export const FOREVER_CLASS_SLUGS = [
  "warrior",
  "paladin",
  "hunter",
  "rogue",
  "priest",
  "shaman",
  "mage",
  "warlock",
  "druid",
] as const;

export type ForeverClassSlug = (typeof FOREVER_CLASS_SLUGS)[number];

export function classNameToSlug(className: string): ForeverClassSlug | null {
  const key = className.trim().toLowerCase();
  return (FOREVER_CLASS_SLUGS as readonly string[]).includes(key)
    ? (key as ForeverClassSlug)
    : null;
}

/** Classic-style: 1 point at level 10 → level - 9, capped at 51 for level 60. */
export function talentPointsForLevel(level: number): number {
  const lvl = Math.max(1, Math.min(60, Math.floor(level)));
  return Math.max(0, Math.min(51, lvl - 9));
}

export interface TalentNodeDef {
  key: string;
  name: string;
  treeIndex: number;
  treeName: string;
  row: number;
  col: number;
  max: number;
  /** Prerequisite talent name within the same class, if any. */
  req?: string | undefined;
  icon?: string | undefined;
  desc: string[];
  passive?: boolean | undefined;
}

export interface TalentTreeDef {
  name: string;
  icon?: string | undefined;
  talents: TalentNodeDef[];
}

export interface TalentClassData {
  classSlug: ForeverClassSlug;
  className: string;
  generated?: string | undefined;
  trees: TalentTreeDef[];
  provenance: IntelProvenance;
}

/** Map of talent key → invested ranks. */
export type TalentAllocation = Record<string, number>;

export interface TalentValidationIssue {
  code: string;
  message: string;
  talentKey?: string | undefined;
}

export interface TalentValidationResult {
  ok: boolean;
  pointsSpent: number;
  pointsAvailable: number;
  issues: TalentValidationIssue[];
}

export interface LiveTalentRank {
  name: string;
  rank: number;
  spellId?: number | undefined;
  treeName?: string | undefined;
}

export interface LiveTreeSummary {
  name: string;
  spentPoints: number;
  talentCount: number;
}

/**
 * loaded — talents present; empty — endpoint answered with zero spent points;
 * unavailable — provider/endpoint failed or data missing (never treated as zero).
 */
export type LiveTalentState = "loaded" | "empty" | "unavailable";

export interface LiveSpecializationSnapshot {
  available: boolean;
  state: LiveTalentState;
  activeSpecName?: string | undefined;
  trees: LiveTreeSummary[];
  talents: LiveTalentRank[];
  rawNote?: string | undefined;
  provenance: IntelProvenance;
}

export interface GearSlotTarget {
  slot: string;
  itemId: number;
  itemName?: string | undefined;
  iconUrl?: string | undefined;
  obtained?: boolean | undefined;
}

export function wowheadForeverItemUrl(itemId: number): string {
  return `https://www.wowhead.com/forever/item=${itemId}`;
}

export function wowheadForeverSpellUrl(spellId: number): string {
  return `https://www.wowhead.com/forever/spell=${spellId}`;
}

/** zamimg sizes: tiny 15px, small 18px, medium 36px, large 56px (largest public original). */
export function zamIconUrl(icon: string, size: "tiny" | "small" | "medium" | "large" = "large"): string {
  const clean = icon.replace(/\.(jpg|png)$/i, "");
  return `https://wow.zamimg.com/images/wow/icons/${size}/${clean}.jpg`;
}
