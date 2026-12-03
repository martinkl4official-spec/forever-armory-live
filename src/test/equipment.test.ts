import { describe, expect, it } from "vitest";

import { qualityLabel, resolveCharacterItemLevel } from "@/lib/equipment";

describe("resolveCharacterItemLevel", () => {
  it("prefers the profile item level when present", () => {
    expect(
      resolveCharacterItemLevel(81, [
        { slot: "HEAD", itemLevel: 40 },
        { slot: "CHEST", itemLevel: 40 },
      ]),
    ).toBe(81);
  });

  it("averages equipped piece levels when profile ilvl is missing", () => {
    expect(
      resolveCharacterItemLevel(undefined, [
        { slot: "HEAD", itemLevel: 70 },
        { slot: "CHEST", itemLevel: 80 },
        { slot: "SHIRT", itemLevel: 1 },
        { slot: "TABARD", itemLevel: 1 },
      ]),
    ).toBe(75);
  });

  it("returns undefined when nothing real is available", () => {
    expect(resolveCharacterItemLevel(null, [{ slot: "HEAD" }])).toBeUndefined();
    expect(resolveCharacterItemLevel(undefined, [])).toBeUndefined();
  });
});

describe("qualityLabel", () => {
  it("labels known qualities", () => {
    expect(qualityLabel("EPIC")).toBe("Epic");
    expect(qualityLabel("LEGENDARY")).toBe("Legendary");
  });
});
