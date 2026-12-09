/**
 * Tests for gear gap analysis logic
 */
import { describe, it, expect } from "vitest";

// Pure logic extracted from GearGapAnalysis component for testing
type GapStatus = "bis" | "close" | "upgrade" | "empty";

function getGapStatus(equippedIlvl: number | null, bisIlvl: number): GapStatus {
  if (equippedIlvl == null) return "empty";
  const diff = bisIlvl - equippedIlvl;
  if (diff <= 0) return "bis";
  if (diff <= 5) return "close";
  return "upgrade";
}

function mapWowSlotToFdb(slot: string): string | null {
  const map: Record<string, string | null> = {
    HEAD: "head",
    NECK: "neck",
    SHOULDER: "shoulders",
    BACK: "back",
    CHEST: "chest",
    WRIST: "wrists",
    HANDS: "hands",
    WAIST: "waist",
    LEGS: "legs",
    FEET: "feet",
    FINGER_1: "finger",
    FINGER_2: "finger2",
    TRINKET_1: "trinket",
    TRINKET_2: "trinket2",
    MAIN_HAND: "main-hand",
    OFF_HAND: "off-hand",
    RANGED: "ranged",
    TABARD: null,
    SHIRT: null,
  };
  const mapped = map[slot];
  if (mapped === null) return null;
  return mapped ?? slot.toLowerCase().replace(/_/g, "-");
}

describe("getGapStatus", () => {
  it("returns empty when equipped ilvl is null", () => {
    expect(getGapStatus(null, 60)).toBe("empty");
  });

  it("returns bis when equipped equals BiS ilvl", () => {
    expect(getGapStatus(60, 60)).toBe("bis");
  });

  it("returns bis when equipped exceeds BiS ilvl", () => {
    expect(getGapStatus(65, 60)).toBe("bis");
  });

  it("returns close when gap is 1-5 ilvls", () => {
    expect(getGapStatus(55, 60)).toBe("close");
    expect(getGapStatus(58, 63)).toBe("close");
  });

  it("returns upgrade when gap exceeds 5 ilvls", () => {
    expect(getGapStatus(45, 60)).toBe("upgrade");
    expect(getGapStatus(50, 65)).toBe("upgrade");
  });

  it("returns close at exactly 5 ilvl gap", () => {
    expect(getGapStatus(55, 60)).toBe("close");
  });

  it("returns upgrade at 6+ ilvl gap", () => {
    expect(getGapStatus(54, 60)).toBe("upgrade");
  });
});

describe("mapWowSlotToFdb", () => {
  it("maps standard slot names", () => {
    expect(mapWowSlotToFdb("HEAD")).toBe("head");
    expect(mapWowSlotToFdb("CHEST")).toBe("chest");
    expect(mapWowSlotToFdb("MAIN_HAND")).toBe("main-hand");
  });

  it("maps finger and trinket with indices", () => {
    expect(mapWowSlotToFdb("FINGER_1")).toBe("finger");
    expect(mapWowSlotToFdb("FINGER_2")).toBe("finger2");
    expect(mapWowSlotToFdb("TRINKET_1")).toBe("trinket");
    expect(mapWowSlotToFdb("TRINKET_2")).toBe("trinket2");
  });

  it("returns null for non-gear slots", () => {
    expect(mapWowSlotToFdb("TABARD")).toBeNull();
    expect(mapWowSlotToFdb("SHIRT")).toBeNull();
  });

  it("falls back to lowercase slot name for unknown slots", () => {
    expect(mapWowSlotToFdb("UNKNOWN_SLOT")).toBe("unknown-slot");
  });
});

describe("gear gap sorting priority", () => {
  const sortOrder = { upgrade: 0, empty: 1, close: 2, bis: 3 } as const;

  it("upgrades sort before at-BiS", () => {
    expect(sortOrder.upgrade).toBeLessThan(sortOrder.bis);
  });

  it("empty slots sort before close", () => {
    expect(sortOrder.empty).toBeLessThan(sortOrder.close);
  });

  it("close sorts before at-BiS", () => {
    expect(sortOrder.close).toBeLessThan(sortOrder.bis);
  });

  it("upgrade has highest priority (0)", () => {
    expect(sortOrder.upgrade).toBe(0);
  });
});

describe("gear gap label generation", () => {
  function gapLabel(status: GapStatus, diff: number): string {
    if (status === "bis") return "At BiS";
    if (status === "close") return `+${diff} ilvl available`;
    if (status === "upgrade") return `+${diff} ilvl upgrade`;
    return "Not equipped";
  }

  it("labels BiS correctly", () => {
    expect(gapLabel("bis", 0)).toBe("At BiS");
  });

  it("labels close with diff", () => {
    expect(gapLabel("close", 3)).toBe("+3 ilvl available");
  });

  it("labels upgrade with diff", () => {
    expect(gapLabel("upgrade", 15)).toBe("+15 ilvl upgrade");
  });

  it("labels empty slot", () => {
    expect(gapLabel("empty", 60)).toBe("Not equipped");
  });
});
