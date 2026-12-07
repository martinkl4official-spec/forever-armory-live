import { describe, expect, it } from "vitest";

import { formatTalentBuildExport } from "@/lib/eclipse-export-build";

describe("eclipse talent export", () => {
  it("lists spent talents without BiS claims", () => {
    const text = formatTalentBuildExport({
      name: "Raid draft",
      classSlug: "warrior",
      level: 60,
      allocation: { "1": 5, "2": 0, "3": 2 },
      note: "Personal",
    });
    expect(text).toContain("# Raid draft");
    expect(text).toContain("1=5");
    expect(text).toContain("3=2");
    expect(text).not.toContain("2=0");
    expect(text).toMatch(/Personal plan only/i);
    expect(text).toMatch(/not ForeverDB BiS/i);
  });
});
