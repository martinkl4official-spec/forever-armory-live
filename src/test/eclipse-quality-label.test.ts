import { describe, expect, it } from "vitest";

import { qualityLabel } from "@/lib/eclipse-quality-label";

describe("qualityLabel", () => {
  it("labels visual budgets", () => {
    expect(qualityLabel("high")).toContain("atmosphere");
    expect(qualityLabel("low")).toContain("Battery");
  });
});
