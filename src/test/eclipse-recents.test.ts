import { beforeEach, describe, expect, it } from "vitest";

import { loadRecentLookups, pushRecentLookup } from "@/lib/eclipse-recents";

describe("eclipse recent lookups", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("stores newest first and dedupes by name", () => {
    pushRecentLookup("Haal", "Jotunhain");
    pushRecentLookup("Other", "Hero");
    pushRecentLookup("Haal", "Jotunhain");
    const list = loadRecentLookups();
    expect(list[0]?.first).toBe("Haal");
    expect(list.filter((r) => r.first === "Haal")).toHaveLength(1);
    expect(list.length).toBe(2);
  });
});
