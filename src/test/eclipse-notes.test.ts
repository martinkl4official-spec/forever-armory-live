import { afterEach, describe, expect, it } from "vitest";

import { loadHeroNote, saveHeroNote } from "@/lib/eclipse-notes";

describe("eclipse hero notes", () => {
  afterEach(() => {
    window.localStorage.removeItem("fa-eclipse-hero-notes");
  });

  it("stores and clears device-local notes", () => {
    expect(loadHeroNote("h1")).toBe("");
    expect(saveHeroNote("h1", "  farm BRD  ")).toBe("farm BRD");
    expect(loadHeroNote("h1")).toBe("farm BRD");
    expect(saveHeroNote("h1", "   ")).toBe("");
    expect(loadHeroNote("h1")).toBe("");
  });
});
