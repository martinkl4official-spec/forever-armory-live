import { describe, expect, it } from "vitest";

import { classLightKey, resolveVisualQuality, shouldAnimateAtmosphere } from "@/lib/ascension";

describe("ascension quality helpers", () => {
  it("normalizes class light keys", () => {
    expect(classLightKey("Hunter")).toBe("hunter");
    expect(classLightKey(" Death Knight ")).toBe("death knight");
    expect(classLightKey(null)).toBe("");
  });

  it("defaults to a valid quality on the server snapshot path", () => {
    expect(["high", "medium", "low"]).toContain(resolveVisualQuality());
  });

  it("honors an explicit quality override", () => {
    expect(resolveVisualQuality("low")).toBe("low");
    expect(shouldAnimateAtmosphere("low")).toBe(false);
    expect(shouldAnimateAtmosphere("high")).toBe(true);
  });
});
