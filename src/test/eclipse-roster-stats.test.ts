import { describe, expect, it } from "vitest";

import { summarizeRoster } from "@/lib/eclipse-roster-stats";
import type { Hero } from "@/lib/journey-types";

function hero(partial: Partial<Hero> & Pick<Hero, "id" | "firstName" | "lastName">): Hero {
  return {
    userId: "u",
    race: null,
    className: null,
    spec: null,
    faction: null,
    level: null,
    itemLevel: null,
    realm: null,
    renderUrl: null,
    avatarUrl: null,
    isPrimary: false,
    lastSyncedAt: null,
    createdAt: "2026-01-01",
    ...partial,
  };
}

describe("summarizeRoster", () => {
  it("averages verified levels and counts factions", () => {
    const facts = summarizeRoster([
      hero({
        id: "1",
        firstName: "A",
        lastName: "One",
        level: 40,
        itemLevel: 50,
        faction: "HORDE",
        className: "Warrior",
      }),
      hero({
        id: "2",
        firstName: "B",
        lastName: "Two",
        level: 50,
        itemLevel: 60,
        faction: "ALLIANCE",
        className: "Warrior",
      }),
    ]);
    expect(facts.count).toBe(2);
    expect(facts.avgLevel).toBe(45);
    expect(facts.avgItemLevel).toBe(55);
    expect(facts.factions).toEqual({ alliance: 1, horde: 1, unknown: 0 });
    expect(facts.classes[0]).toEqual({ name: "Warrior", count: 2 });
  });
});
