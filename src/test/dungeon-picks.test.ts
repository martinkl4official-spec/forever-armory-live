import { describe, expect, it } from "vitest";
import {
  bestDungeonPicks,
  indexDungeonDrops,
  isAvailableInstance,
} from "@/lib/intelligence/dungeon-picks";
import type {
  FdbBisItem,
  FdbBisSlot,
  FdbDungeonDetail,
  FdbDungeonDrop,
} from "@/lib/intelligence/providers/foreverdb-api";

const dungeon: FdbDungeonDetail = {
  id: 349,
  name: "Maraudon",
  kind: "dungeon",
  announced: true,
  level: 42,
  levelRange: [46, 55],
  players: 5,
  url: "",
  bosses: [],
};
const drop = (itemId: number, extra: Partial<FdbDungeonDrop> = {}): FdbDungeonDrop => ({
  itemId,
  name: "Drop",
  quality: "Rare",
  qualityId: 3,
  itemLevel: 49,
  slot: "Head",
  seenInForever: true,
  requiredLevel: 42,
  ...extra,
});
const rank = (itemId: number, score: number): FdbBisItem => ({
  itemId,
  name: `Item ${itemId}`,
  score,
  fromLevel: 42,
  itemLevel: 49,
  quality: 3,
  percentBelowBest: 0,
  ease: "easy",
  seenInForever: true,
  url: "",
});

describe("hero dungeon loot", () => {
  it("only indexes drops seen in Forever that match the hero’s class and level", () => {
    expect(isAvailableInstance(dungeon, 46)).toBe(true);
    expect(isAvailableInstance(dungeon, 41)).toBe(false);
    expect(isAvailableInstance({ ...dungeon, announced: false }, 46)).toBe(false);
    const sources = indexDungeonDrops(
      [
        {
          ...dungeon,
          bosses: [
            {
              encounterId: 1,
              name: "Razorlash",
              loot: [
                drop(1),
                drop(2, { requiredLevel: 50 }),
                drop(3, { classes: ["Mage"] }),
                drop(4, { seenInForever: false }),
                drop(5),
              ],
            },
          ],
          trashLoot: [drop(1, { from: "Meshlok the Harvester", classes: ["Hunter"] })],
        },
      ],
      new Set([1, 2, 3, 4]),
      "Hunter",
      46,
    );
    expect(Object.keys(sources)).toEqual(["1"]);
    expect(sources[1]?.map((source) => source.boss)).toEqual([
      "Razorlash",
      "Meshlok the Harvester",
    ]);
  });

  it("drops equipped items and known downgrades and finds the best remaining boss drop", () => {
    const slots: FdbBisSlot[] = [
      {
        slot: "head",
        best: rank(9, 60),
        alternatives: [rank(1, 50), rank(2, 45), rank(3, 35)],
        enhancements: [],
      },
      { slot: "off", best: rank(5, 40), alternatives: [], enhancements: [] },
    ];
    const sources = indexDungeonDrops(
      [
        {
          ...dungeon,
          bosses: [
            { encounterId: 1, name: "Razorlash", loot: [drop(1), drop(2), drop(3), drop(5)] },
          ],
        },
      ],
      new Set([1, 2, 3, 5]),
      "Hunter",
      46,
    );
    expect(
      bestDungeonPicks(
        slots,
        sources,
        [
          { slot: "HEAD", id: 2 },
          { slot: "MAIN_HAND", id: 30, inventoryType: "Two-Hand" },
        ],
        46,
      ),
    ).toMatchObject([{ slot: "HEAD", item: { itemId: 1 }, status: "Higher ranked" }]);
    expect(bestDungeonPicks(slots, sources, [{ slot: "HEAD", id: 99 }], 46)[0]?.status).toBe(
      "Ranked option",
    );
    expect(bestDungeonPicks(slots, sources, null, 46)[0]?.status).toBe("Ranked option");
  });
});
