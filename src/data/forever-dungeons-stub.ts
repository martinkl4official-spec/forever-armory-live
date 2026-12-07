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
  {
    id: "rfk",
    name: "Razorfen Kraul",
    tier: "dungeon",
    levelHint: "25–35",
    notes: "Personal targets only until loot sync exists.",
  },
  {
    id: "sm",
    name: "Scarlet Monastery",
    tier: "dungeon",
    levelHint: "28–40",
    notes: "Multi-wing; acquisition matching stays ForeverDB-gated.",
  },
  {
    id: "uldaman",
    name: "Uldaman",
    tier: "dungeon",
    levelHint: "36–45",
    notes: "No invented boss tables in the stub catalog.",
  },
  {
    id: "zf",
    name: "Zul'Farrak",
    tier: "dungeon",
    levelHint: "42–48",
    notes: "Use Gear Intelligence gaps as your checklist.",
  },
  {
    id: "mara",
    name: "Maraudon",
    tier: "dungeon",
    levelHint: "40–52",
    notes: "Party Intelligence will later share missing-slot context.",
  },
  {
    id: "st",
    name: "Temple of Atal'Hakkar",
    tier: "dungeon",
    levelHint: "47–55",
    notes: "Stub entry — loot requires ForeverDB.",
  },
  {
    id: "brd",
    name: "Blackrock Depths",
    tier: "dungeon",
    levelHint: "48–60",
    notes: "Large instance; keep personal targets honest.",
  },
];
