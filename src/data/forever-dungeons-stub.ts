/**
 * Placeholder Forever dungeon catalog structure.
 * Real loot tables activate only when ForeverDB is configured — do not invent drops.
 */
export type ForeverDungeonStub = {
  id: string;
  name: string;
  tier: "dungeon" | "raid" | "world";
  levelHint: string;
  notes: string;
};

export const FOREVER_DUNGEON_STUBS: ForeverDungeonStub[] = [
  {
    id: "rfc",
    name: "Ragefire Chasm",
    tier: "dungeon",
    levelHint: "13–18",
    notes: "Acquisition matching requires ForeverDB loot sync.",
  },
  {
    id: "wc",
    name: "Wailing Caverns",
    tier: "dungeon",
    levelHint: "15–25",
    notes: "Use personal gear targets until ForeverDB is live.",
  },
  {
    id: "deadmines",
    name: "The Deadmines",
    tier: "dungeon",
    levelHint: "15–23",
    notes: "No fabricated boss drops in Eclipse.",
  },
  {
    id: "sfk",
    name: "Shadowfang Keep",
    tier: "dungeon",
    levelHint: "18–25",
    notes: "Track missing slots in Gear Intelligence.",
  },
  {
    id: "stockades",
    name: "The Stockade",
    tier: "dungeon",
    levelHint: "22–30",
    notes: "Party Intelligence will later map friends' gaps here.",
  },
  {
    id: "gnomer",
    name: "Gnomeregan",
    tier: "dungeon",
    levelHint: "24–34",
    notes: "ForeverDB activation unlocks verified loot rows.",
  },
];
