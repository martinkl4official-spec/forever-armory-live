import { afterEach, expect, it, vi } from "vitest";

import { fetchCharacter } from "@/lib/blizzard.server";

vi.mock("@/lib/intelligence/providers/foreverdb-api", () => ({
  fdbGetItem: vi.fn(async (id: number) => ({
    ok: true,
    item: id === 102 ? { itemLevel: 50 } : { hidden: true },
  })),
}));

afterEach(() => vi.unstubAllGlobals());

it("fills missing equipped item levels, maps profession ranks, and bypasses cache on refresh", async () => {
  const gear = [
    { item: { id: 101 }, slot: { type: "HEAD" }, name: "Head" },
    { item: { id: 102 }, slot: { type: "CHEST" }, name: "Chest" },
    { item: { id: 103 }, slot: { type: "LEGS" }, name: "Legs" },
    { item: { id: 104 }, slot: { type: "SHIRT" }, name: "Shirt", level: { value: 1 } },
  ];
  const mockFetch = vi.fn(async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    if (path.includes("/profile/")) expect(init?.cache).toBe("no-store");
    if (path.endsWith("/item/101")) return Response.json({ level: 40 });
    if (path.includes("/data/")) return new Response(null, { status: 404 });
    if (path.endsWith("/equipment")) return Response.json({ equipped_items: gear });
    if (path.endsWith("/character-media")) return new Response(null, { status: 404 });
    if (path.endsWith("/professions")) {
      return Response.json({
        primaries: [
          {
            profession: { name: "Leatherworking" },
            specialization: { name: "Elemental" },
            tiers: [{ skill_points: 225, max_skill_points: 225 }],
          },
        ],
        secondaries: [
          {
            profession: { name: "Cooking" },
            tiers: [{ skill_points: 300, max_skill_points: 300 }],
          },
        ],
      });
    }
    return Response.json({ name: "Test", level: 46, equipped_item_level: 0 });
  });
  vi.stubGlobal("fetch", mockFetch);

  const character = await fetchCharacter("Test", "Hero", "test-token", true);
  expect(character?.itemLevel).toBe(45);
  expect(character?.itemLevelCoverage).toEqual({ known: 2, equipped: 3 });
  expect(character?.itemLevelsFromForeverDb).toBe(true);
  expect(character?.items.map((item) => item.itemLevel)).toEqual([40, 50, undefined, 1]);
  expect(character?.professions).toEqual([
    {
      name: "Leatherworking",
      category: "primary",
      rank: 225,
      maxRank: 225,
      specialization: "Elemental",
    },
    { name: "Cooking", category: "secondary", rank: 300, maxRank: 300 },
  ]);
});
