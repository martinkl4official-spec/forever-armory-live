import type { Hero } from "@/lib/journey-types";

export type RosterFacts = {
  count: number;
  avgLevel: number | null;
  avgItemLevel: number | null;
  factions: { alliance: number; horde: number; unknown: number };
  classes: Array<{ name: string; count: number }>;
};

/** Factual roster aggregates from saved heroes only. */
export function summarizeRoster(heroes: Hero[]): RosterFacts {
  const levels = heroes.map((h) => h.level).filter((n): n is number => typeof n === "number");
  const ilvls = heroes.map((h) => h.itemLevel).filter((n): n is number => typeof n === "number");
  const factions = { alliance: 0, horde: 0, unknown: 0 };
  const classMap = new Map<string, number>();

  for (const hero of heroes) {
    if (hero.faction === "ALLIANCE") factions.alliance += 1;
    else if (hero.faction === "HORDE") factions.horde += 1;
    else factions.unknown += 1;
    const cls = hero.className?.trim() || "Unknown";
    classMap.set(cls, (classMap.get(cls) ?? 0) + 1);
  }

  const avg = (nums: number[]) =>
    nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null;

  return {
    count: heroes.length,
    avgLevel: avg(levels),
    avgItemLevel: avg(ilvls),
    factions,
    classes: [...classMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  };
}
