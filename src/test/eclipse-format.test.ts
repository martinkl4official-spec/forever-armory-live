import { describe, expect, it } from "vitest";

import { formatIlvl, formatLevel, plural } from "@/lib/eclipse-format";

describe("eclipse format helpers", () => {
  it("formats levels and ilvl", () => {
    expect(formatLevel(42)).toBe("L42");
    expect(formatLevel(null)).toBe("—");
    expect(formatIlvl(55.6)).toBe("56");
    expect(formatIlvl(undefined)).toBe("—");
  });

  it("plurals cleanly", () => {
    expect(plural(1, "hero", "heroes")).toBe("1 hero");
    expect(plural(3, "hero", "heroes")).toBe("3 heroes");
  });
});
