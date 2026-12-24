export type Quality =
  "POOR" | "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY" | "ARTIFACT" | "HEIRLOOM";

export type SlotType =
  | "HEAD"
  | "NECK"
  | "SHOULDER"
  | "BACK"
  | "CHEST"
  | "SHIRT"
  | "TABARD"
  | "WRIST"
  | "HANDS"
  | "WAIST"
  | "LEGS"
  | "FEET"
  | "FINGER_1"
  | "FINGER_2"
  | "TRINKET_1"
  | "TRINKET_2"
  | "MAIN_HAND"
  | "OFF_HAND"
  | "RANGED";

export interface ItemStatLine {
  text: string;
  /** True when Blizzard marks the line as an equip bonus (often green). */
  isEquipBonus?: boolean | undefined;
  isNegated?: boolean | undefined;
}

export interface ItemEnchantmentLine {
  text: string;
  sourceItemName?: string | undefined;
}

export interface ItemSocketLine {
  text: string;
  gemName?: string | undefined;
  empty?: boolean | undefined;
  iconUrl?: string | undefined;
}

export interface ItemSpellLine {
  /** Full Blizzard description, e.g. "Equip: Increases your…". */
  text: string;
  spellName?: string | undefined;
}

export interface ItemSetBonusLine {
  text: string;
  active?: boolean | undefined;
  requiredCount?: number | undefined;
}

export interface ItemSetInfo {
  name: string;
  summary?: string | undefined;
  pieces: Array<{ name: string; equipped?: boolean | undefined }>;
  bonuses: ItemSetBonusLine[];
}

export interface EquippedItem {
  id: number;
  slot: SlotType;
  slotName: string;
  name: string;
  quality: Quality;
  itemLevel?: number | undefined;
  subclass?: string | undefined;
  /** Armor / weapon damage / primary numeric stats (display strings from Blizzard). */
  stats: string[];
  /** Structured stats when Blizzard provides typed entries. */
  statLines?: ItemStatLine[] | undefined;
  iconUrl?: string | undefined;
  binding?: string | undefined;
  inventoryType?: string | undefined;
  armor?: string | undefined;
  weaponDamage?: string | undefined;
  weaponDps?: string | undefined;
  weaponSpeed?: string | undefined;
  durability?: string | undefined;
  uniqueEquipped?: string | undefined;
  description?: string | undefined;
  levelRequirement?: string | undefined;
  classRequirement?: string | undefined;
  enchantments?: ItemEnchantmentLine[] | undefined;
  sockets?: ItemSocketLine[] | undefined;
  spells?: ItemSpellLine[] | undefined;
  set?: ItemSetInfo | undefined;
  transmog?: string | undefined;
}

export interface CharacterProfession {
  name: string;
  category: "primary" | "secondary";
  rank: number;
  maxRank?: number;
  specialization?: string;
}

export interface Character {
  name: string;
  surname?: string | undefined;
  /** Ruleset name on Forever (e.g. Normal), or sample realm label. */
  realm: string;
  realmSlug: string;
  level: number;
  race: string;
  className: string;
  spec?: string | undefined;
  faction: "ALLIANCE" | "HORDE" | "NEUTRAL";
  gender?: string | undefined;
  guild?: string | undefined;
  itemLevel?: number | undefined;
  itemLevelCoverage?: { known: number; equipped: number } | undefined;
  itemLevelsFromForeverDb?: boolean | undefined;
  professions?: CharacterProfession[] | undefined;
  lastLogin?: number | undefined;
  /** Official Blizzard Forever render (main-raw), when character-media is available. */
  renderUrl?: string | undefined;
  avatarUrl?: string | undefined;
  usesPreviousPortrait?: boolean | undefined;
  items: EquippedItem[];
}

export function characterFullName(c: Pick<Character, "name" | "surname">): string {
  return c.surname ? `${c.name} ${c.surname}` : c.name;
}

export type LookupResult =
  | { status: "ok"; source: "blizzard" | "sample"; character: Character }
  | { status: "not_found"; source: "blizzard" | "sample" }
  | { status: "error"; message: string };

export interface Realm {
  name: string;
  slug: string;
}

export const LEFT_SLOTS: SlotType[] = [
  "HEAD",
  "NECK",
  "SHOULDER",
  "BACK",
  "CHEST",
  "SHIRT",
  "TABARD",
  "WRIST",
];
export const RIGHT_SLOTS: SlotType[] = [
  "HANDS",
  "WAIST",
  "LEGS",
  "FEET",
  "FINGER_1",
  "FINGER_2",
  "TRINKET_1",
  "TRINKET_2",
];
export const WEAPON_SLOTS: SlotType[] = ["MAIN_HAND", "OFF_HAND", "RANGED"];

export const SLOT_LABELS: Record<SlotType, string> = {
  HEAD: "Head",
  NECK: "Neck",
  SHOULDER: "Shoulders",
  BACK: "Back",
  CHEST: "Chest",
  SHIRT: "Shirt",
  TABARD: "Tabard",
  WRIST: "Wrists",
  HANDS: "Hands",
  WAIST: "Waist",
  LEGS: "Legs",
  FEET: "Feet",
  FINGER_1: "Ring",
  FINGER_2: "Ring",
  TRINKET_1: "Trinket",
  TRINKET_2: "Trinket",
  MAIN_HAND: "Main Hand",
  OFF_HAND: "Off Hand",
  RANGED: "Ranged",
};
