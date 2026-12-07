import { afterEach, describe, expect, it } from "vitest";

import { loadPinnedHeroIds, sortHeroesByPins, togglePinnedHero } from "@/lib/eclipse-pins";

describe("eclipse pins", () => {
  afterEach(() => {
    window.localStorage.removeItem("fa-eclipse-pinned-heroes");
  });

  it("toggles pin membership", () => {
    expect(loadPinnedHeroIds()).toEqual([]);
    expect(togglePinnedHero("a")).toEqual(["a"]);
    expect(togglePinnedHero("b")).toEqual(["b", "a"]);
    expect(togglePinnedHero("a")).toEqual(["b"]);
  });

  it("sorts pinned heroes first while preserving relative order", () => {
    togglePinnedHero("c");
    togglePinnedHero("a");
    const sorted = sortHeroesByPins(
      [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }],
      loadPinnedHeroIds(),
    );
    expect(sorted.map((h) => h.id)).toEqual(["a", "c", "b", "d"]);
  });
});
