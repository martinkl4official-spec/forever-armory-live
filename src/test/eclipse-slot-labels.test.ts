import { describe, expect, it } from "vitest";

import { slotLabel } from "@/lib/eclipse-slot-labels";

describe("eclipse slot labels", () => {
  it("maps known slots and falls back", () => {
    expect(slotLabel("CHEST")).toBe("Chest");
    expect(slotLabel("MAIN_HAND")).toBe("Main hand");
  });
});
