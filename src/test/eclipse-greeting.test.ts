import { describe, expect, it } from "vitest";

import { eclipseGreeting } from "@/lib/eclipse-greeting";

describe("eclipseGreeting", () => {
  it("maps hours to watch labels", () => {
    expect(eclipseGreeting(new Date(2026, 0, 1, 3))).toBe("Late watch");
    expect(eclipseGreeting(new Date(2026, 0, 1, 9))).toBe("Morning");
    expect(eclipseGreeting(new Date(2026, 0, 1, 14))).toBe("Afternoon");
    expect(eclipseGreeting(new Date(2026, 0, 1, 19))).toBe("Evening");
    expect(eclipseGreeting(new Date(2026, 0, 1, 22))).toBe("Night watch");
  });
});
