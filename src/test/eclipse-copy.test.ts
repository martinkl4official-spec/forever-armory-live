import { describe, expect, it } from "vitest";

import { ECLIPSE_EMPTY } from "@/lib/eclipse-copy";

describe("eclipse copy", () => {
  it("keeps ForeverDB messaging free of fabricated BiS claims", () => {
    expect(ECLIPSE_EMPTY.foreverDb.toLowerCase()).toContain("foreverdb");
    expect(ECLIPSE_EMPTY.noGearSets.toLowerCase()).toContain("never presented as bis");
  });

  it("covers core empty states", () => {
    expect(ECLIPSE_EMPTY.noHero.length).toBeGreaterThan(20);
    expect(ECLIPSE_EMPTY.noBuilds.length).toBeGreaterThan(10);
    expect(ECLIPSE_EMPTY.partyIntel.length).toBeGreaterThan(10);
  });
});
