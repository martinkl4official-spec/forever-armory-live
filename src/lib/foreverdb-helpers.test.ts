/**
 * Tests for ForeverDB integration helpers
 */
import { describe, it, expect } from "vitest";

// Test the pure logic helpers used to process ForeverDB BiS responses
describe("BiS slot sorting", () => {
  const SLOT_ORDER = [
    "head", "neck", "shoulders", "back", "chest", "wrists",
    "hands", "waist", "legs", "feet",
    "finger", "finger2",
    "trinket", "trinket2",
    "main-hand", "off-hand", "ranged",
  ];

  function sortSlots(slots: Array<{ slot: string }>): Array<{ slot: string }> {
    return [...slots].sort((a, b) => {
      const ai = SLOT_ORDER.indexOf(a.slot);
      const bi = SLOT_ORDER.indexOf(b.slot);
      if (ai === -1 && bi === -1) return a.slot.localeCompare(b.slot);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  }

  it("sorts known slots in correct order", () => {
    const input = [
      { slot: "feet" },
      { slot: "head" },
      { slot: "chest" },
    ];
    const result = sortSlots(input);
    expect(result.map((s) => s.slot)).toEqual(["head", "chest", "feet"]);
  });

  it("puts unknown slots at the end", () => {
    const input = [
      { slot: "unknown-slot" },
      { slot: "head" },
    ];
    const result = sortSlots(input);
    expect(result[0]!.slot).toBe("head");
    expect(result[1]!.slot).toBe("unknown-slot");
  });

  it("handles empty array", () => {
    expect(sortSlots([])).toEqual([]);
  });

  it("handles single item", () => {
    expect(sortSlots([{ slot: "neck" }])).toEqual([{ slot: "neck" }]);
  });

  it("sorts all standard slots correctly", () => {
    const shuffled = [...SLOT_ORDER].reverse().map((slot) => ({ slot }));
    const sorted = sortSlots(shuffled);
    expect(sorted.map((s) => s.slot)).toEqual(SLOT_ORDER);
  });
});

describe("BiS ease classification", () => {
  function classifyEase(ease: string): "easy" | "effort" | "unknown" {
    if (ease === "easy") return "easy";
    if (ease.includes("effort")) return "effort";
    return "unknown";
  }

  it("classifies 'easy' correctly", () => {
    expect(classifyEase("easy")).toBe("easy");
  });

  it("classifies 'some effort' as effort", () => {
    expect(classifyEase("some effort")).toBe("effort");
  });

  it("classifies 'source not known yet' as unknown", () => {
    expect(classifyEase("source not known yet")).toBe("unknown");
  });

  it("classifies unknown ease strings", () => {
    expect(classifyEase("raid")).toBe("unknown");
    expect(classifyEase("pvp rank")).toBe("unknown");
  });
});

describe("ForeverDB dungeon loot grouping", () => {
  type Drop = { name: string; boss: string | null; quality: string };

  function groupByBoss(drops: Drop[]): Map<string, Drop[]> {
    const map = new Map<string, Drop[]>();
    for (const drop of drops) {
      const key = drop.boss ?? "Unknown boss";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(drop);
    }
    return map;
  }

  it("groups drops by boss name", () => {
    const drops: Drop[] = [
      { name: "Sword", boss: "Onyxia", quality: "Epic" },
      { name: "Staff", boss: "Ragnaros", quality: "Rare" },
      { name: "Shield", boss: "Onyxia", quality: "Rare" },
    ];
    const result = groupByBoss(drops);
    expect(result.get("Onyxia")).toHaveLength(2);
    expect(result.get("Ragnaros")).toHaveLength(1);
  });

  it("uses 'Unknown boss' for null boss", () => {
    const drops: Drop[] = [{ name: "Item", boss: null, quality: "Common" }];
    const result = groupByBoss(drops);
    expect(result.has("Unknown boss")).toBe(true);
  });

  it("handles empty drops", () => {
    const result = groupByBoss([]);
    expect(result.size).toBe(0);
  });
});

describe("ForeverDB class name normalization", () => {
  function normalizeClass(name: string): string {
    return name.trim().toLowerCase().replace(/\s+/g, "-");
  }

  it("lowercases and hyphenates", () => {
    expect(normalizeClass("Death Knight")).toBe("death-knight");
  });

  it("handles single word classes", () => {
    expect(normalizeClass("Warrior")).toBe("warrior");
  });

  it("trims whitespace", () => {
    expect(normalizeClass("  Druid  ")).toBe("druid");
  });

  it("handles all nine Forever classes", () => {
    const classes = ["Warrior", "Paladin", "Hunter", "Rogue", "Priest", "Shaman", "Mage", "Warlock", "Druid"];
    for (const c of classes) {
      expect(normalizeClass(c)).toBe(c.toLowerCase());
    }
  });
});

describe("ForeverDB item quality display", () => {
  const QUALITY_NAMES: Record<number, string> = {
    0: "Poor",
    1: "Common",
    2: "Uncommon",
    3: "Rare",
    4: "Epic",
    5: "Legendary",
  };

  it("maps standard quality IDs to names", () => {
    expect(QUALITY_NAMES[2]).toBe("Uncommon");
    expect(QUALITY_NAMES[4]).toBe("Epic");
    expect(QUALITY_NAMES[5]).toBe("Legendary");
  });

  it("covers all classic wow quality tiers", () => {
    for (let i = 0; i <= 5; i++) {
      expect(QUALITY_NAMES[i]).toBeTruthy();
    }
  });
});
