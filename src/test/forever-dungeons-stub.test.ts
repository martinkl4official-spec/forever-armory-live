import { describe, expect, it } from "vitest";

import { FOREVER_DUNGEON_STUBS } from "@/data/forever-dungeons-stub";

describe("forever dungeon stubs", () => {
  it("lists curated names without inventing loot tables", () => {
    expect(FOREVER_DUNGEON_STUBS.length).toBeGreaterThan(3);
    for (const d of FOREVER_DUNGEON_STUBS) {
      expect(d.name.length).toBeGreaterThan(2);
      expect(d).not.toHaveProperty("loot");
      expect(d.notes.toLowerCase()).not.toMatch(/guaranteed drop|bis from/);
    }
  });
});
