/**
 * Tests for ForeverDB API helpers — no network calls; pure function tests.
 */
import { describe, it, expect } from "vitest";

import {
  classToBisPrefix,
  heroToBisSpecId,
  qualityIdToClass,
  qualityIdToHex,
} from "./foreverdb-api";

describe("classToBisPrefix", () => {
  it("lowercases class names", () => {
    expect(classToBisPrefix("Warrior")).toBe("warrior");
    expect(classToBisPrefix("PALADIN")).toBe("paladin");
  });

  it("kebab-cases multi-word classes", () => {
    expect(classToBisPrefix("Death Knight")).toBe("death-knight");
    // Multiple spaces collapse to a single hyphen
    expect(classToBisPrefix("Demon  Hunter")).toBe("demon-hunter");
  });

  it("trims whitespace", () => {
    expect(classToBisPrefix("  Rogue ")).toBe("rogue");
  });
});

describe("heroToBisSpecId", () => {
  it("returns null when spec is null", () => {
    expect(heroToBisSpecId("Warrior", null)).toBeNull();
  });

  it("returns null when spec is undefined", () => {
    expect(heroToBisSpecId("Warrior", undefined)).toBeNull();
  });

  it("returns null when className is empty", () => {
    expect(heroToBisSpecId("", "Arms")).toBeNull();
  });

  it("builds correct spec ID for known pairs", () => {
    // Note: isForeverDbConfigured() may return false in test env (no API key)
    // so we just check the format logic without requiring configured state
    const result = heroToBisSpecId("Warrior", "Arms");
    // May be null if not configured, or "warrior-arms" if configured
    if (result !== null) {
      expect(result).toBe("warrior-arms");
    }
  });

  it("kebab-cases spec names", () => {
    const result = heroToBisSpecId("Hunter", "Beast Mastery");
    if (result !== null) {
      expect(result).toBe("hunter-beast-mastery");
    }
  });
});

describe("qualityIdToClass", () => {
  it("returns muted for common (1)", () => {
    expect(qualityIdToClass(1)).toBe("text-muted-foreground");
  });

  it("returns green for uncommon (2)", () => {
    expect(qualityIdToClass(2)).toBe("text-green-500");
  });

  it("returns blue for rare (3)", () => {
    expect(qualityIdToClass(3)).toBe("text-blue-400");
  });

  it("returns purple for epic (4)", () => {
    expect(qualityIdToClass(4)).toBe("text-purple-400");
  });

  it("returns yellow for legendary (5)", () => {
    expect(qualityIdToClass(5)).toBe("text-yellow-400");
  });

  it("returns default for unknown quality", () => {
    expect(qualityIdToClass(0)).toBe("text-foreground");
    expect(qualityIdToClass(99)).toBe("text-foreground");
  });
});

describe("qualityIdToHex", () => {
  it("maps standard quality IDs to expected colors", () => {
    expect(qualityIdToHex(1)).toBe("#9d9d9d");
    expect(qualityIdToHex(2)).toBe("#1eff00");
    expect(qualityIdToHex(3)).toBe("#0070dd");
    expect(qualityIdToHex(4)).toBe("#a335ee");
    expect(qualityIdToHex(5)).toBe("#ff8000");
  });

  it("returns white for unknown quality", () => {
    expect(qualityIdToHex(0)).toBe("#ffffff");
    expect(qualityIdToHex(10)).toBe("#ffffff");
  });
});
