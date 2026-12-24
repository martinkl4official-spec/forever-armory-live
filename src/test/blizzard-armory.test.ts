import { afterEach, expect, it, vi } from "vitest";

import { fetchCharacter } from "@/lib/blizzard.server";
import { withPreviousPortrait } from "@/lib/character-portrait";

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

it("refreshes transmog and character media independently of equipped item IDs", async () => {
  let snapshot = 0;
  const appearances = [
    { item: { name: "Old shoulders" } },
    {
      item: { name: "New shoulders" },
      second_item: { name: "Different off-side" },
      display_string: "Transmogrified to:\nNew shoulders\nDifferent off-side",
    },
    undefined,
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      expect(init?.cache).toBe("no-store");
      expect(new Headers(init?.headers).get("Cache-Control")).toBe("no-cache");
      if (path.endsWith("/equipment")) {
        return Response.json({
          equipped_items: [
            {
              item: { id: 101 },
              slot: { type: "SHOULDER" },
              level: { value: 40 },
              name: "Equipped shoulders",
              transmog: appearances[snapshot],
            },
          ],
        });
      }
      if (path.endsWith("/character-media")) {
        return Response.json({
          assets: [
            {
              key: snapshot === 0 ? "main-raw" : "avatar",
              value: `https://render.worldofwarcraft.com/test-${snapshot}.png`,
            },
          ],
        });
      }
      if (path.endsWith("/professions")) return Response.json({});
      return Response.json({ name: "Test", level: 46, equipped_item_level: 40 });
    }),
  );

  const before = await fetchCharacter("Test", "Hero", "test-token", true);
  expect(before?.items[0]?.transmog).toBe("Old shoulders");
  expect(before?.renderUrl).toContain("test-0.png");

  snapshot = 1;
  const changed = await fetchCharacter("Test", "Hero", "test-token", true);
  expect(changed?.items[0]).toMatchObject({
    id: 101,
    name: "Equipped shoulders",
    transmog: "New shoulders / Different off-side",
  });
  expect(changed?.renderUrl).toBeUndefined();
  expect(changed?.avatarUrl).toContain("test-1.png");
  if (!changed) throw new Error("Missing refreshed snapshot");
  expect(withPreviousPortrait(changed, before ?? undefined)).toBe(changed);
  expect(
    withPreviousPortrait({ ...changed, avatarUrl: undefined }, before ?? undefined),
  ).toMatchObject({ renderUrl: before?.renderUrl, usesPreviousPortrait: true });

  snapshot = 2;
  const removed = await fetchCharacter("Test", "Hero", "test-token", true);
  expect(removed?.items[0]?.transmog).toBeUndefined();
});
