import { describe, expect, it } from "vitest";

import { buildAdvisorTips } from "@/lib/eclipse-advisor";

describe("eclipse advisor", () => {
  it("only advises on gear and saved plans when their counts are known", () => {
    const tips = buildAdvisorTips({
      hasHero: true,
      level: 60,
      itemLevel: 42,
      equippedCount: null,
      liveTalentPoints: null,
      liveTalentState: null,
      talentBuildCount: null,
      gearSetCount: null,
      socialAlerts: 0,
    });
    expect(tips).toEqual([]);
  });

  it("prompts to claim a hero when roster is empty", () => {
    const tips = buildAdvisorTips({
      hasHero: false,
      level: null,
      itemLevel: null,
      equippedCount: 0,
      liveTalentPoints: null,
      liveTalentState: null,
      talentBuildCount: 0,
      gearSetCount: 0,
      socialAlerts: 0,
    });
    expect(tips[0]?.id).toBe("claim-hero");
  });

  it("flags remaining talent points from verified live allocation", () => {
    const tips = buildAdvisorTips({
      hasHero: true,
      level: 42,
      itemLevel: 40,
      equippedCount: 14,
      liveTalentPoints: 20,
      liveTalentState: "loaded",
      talentBuildCount: 1,
      gearSetCount: 1,
      socialAlerts: 0,
    });
    expect(tips.some((t) => t.id === "talents-remaining")).toBe(true);
  });

  it("never invents BiS when gear is incomplete", () => {
    const tips = buildAdvisorTips({
      hasHero: true,
      level: 60,
      itemLevel: null,
      equippedCount: 10,
      liveTalentPoints: 51,
      liveTalentState: "loaded",
      talentBuildCount: 0,
      gearSetCount: 0,
      socialAlerts: 2,
    });
    expect(tips.some((t) => t.id === "empty-slots")).toBe(true);
    expect(tips.every((t) => !/bis/i.test(t.title + t.detail))).toBe(true);
  });

  it("celebrates a complete companion stack without fabricating loot", () => {
    const tips = buildAdvisorTips({
      hasHero: true,
      level: 60,
      itemLevel: 66,
      equippedCount: 17,
      liveTalentPoints: 51,
      liveTalentState: "loaded",
      talentBuildCount: 2,
      gearSetCount: 1,
      socialAlerts: 0,
    });
    expect(tips.some((t) => t.id === "companion-ready")).toBe(true);
    expect(tips.every((t) => !/bis/i.test(t.title + t.detail))).toBe(true);
  });
});
