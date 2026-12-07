import { describe, expect, it } from "vitest";

import { formatGearSetExport } from "@/lib/eclipse-export-gear";

describe("eclipse gear export", () => {
  it("lists personal targets without inventing BiS", () => {
    const text = formatGearSetExport({
      name: "Dungeon kit",
      activity: "pve",
      description: null,
      notes: null,
      slots: {
        HEAD: { itemId: 1, itemName: "Helm", obtained: true },
        CHEST: { itemId: 2, obtained: false },
      },
    });
    expect(text).toContain("# Dungeon kit");
    expect(text).toContain("HEAD: Helm (obtained)");
    expect(text).toContain("CHEST: item#2 (missing)");
    expect(text).toMatch(/Personal target only/i);
  });
});
