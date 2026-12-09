/**
 * Tests for the Personal Journey milestone system
 */
import { beforeEach, describe, expect, it } from "vitest";

import {
  addMilestone,
  formatMilestoneDate,
  loadMilestones,
  milestoneIcon,
  removeMilestone,
  type MilestoneType,
} from "./eclipse-journey";

const HERO_ID = "hero-test-001";
const HERO_ID_2 = "hero-test-002";

beforeEach(() => {
  // Clear localStorage before each test
  try {
    localStorage.removeItem("fa-eclipse-journey-v1");
  } catch {
    // ignore
  }
});

describe("addMilestone", () => {
  it("adds a milestone for a hero", () => {
    addMilestone(HERO_ID, "level", "Hit Level 20", "Finally!");
    const milestones = loadMilestones(HERO_ID);
    expect(milestones).toHaveLength(1);
    expect(milestones[0]!.title).toBe("Hit Level 20");
    expect(milestones[0]!.type).toBe("level");
    expect(milestones[0]!.heroId).toBe(HERO_ID);
  });

  it("stores achievedAt timestamp", () => {
    addMilestone(HERO_ID, "dungeon", "Cleared SM", "");
    const m = loadMilestones(HERO_ID)[0];
    expect(m?.achievedAt).toBeTruthy();
    expect(new Date(m!.achievedAt).getTime()).toBeGreaterThan(0);
  });

  it("generates unique IDs per milestone", () => {
    addMilestone(HERO_ID, "custom", "First", "");
    addMilestone(HERO_ID, "custom", "Second", "");
    const milestones = loadMilestones(HERO_ID);
    expect(milestones[0]!.id).not.toBe(milestones[1]!.id);
  });

  it("puts newest milestones first", () => {
    addMilestone(HERO_ID, "level", "First milestone", "");
    addMilestone(HERO_ID, "item", "Second milestone", "");
    const milestones = loadMilestones(HERO_ID);
    expect(milestones[0]!.title).toBe("Second milestone");
    expect(milestones[1]!.title).toBe("First milestone");
  });
});

describe("loadMilestones", () => {
  it("returns empty array when nothing saved", () => {
    expect(loadMilestones(HERO_ID)).toEqual([]);
  });

  it("filters by heroId", () => {
    addMilestone(HERO_ID, "level", "Hero 1 milestone", "");
    addMilestone(HERO_ID_2, "item", "Hero 2 milestone", "");
    expect(loadMilestones(HERO_ID)).toHaveLength(1);
    expect(loadMilestones(HERO_ID)[0]!.title).toBe("Hero 1 milestone");
  });

  it("returns all milestones when no heroId filter", () => {
    addMilestone(HERO_ID, "level", "M1", "");
    addMilestone(HERO_ID_2, "item", "M2", "");
    expect(loadMilestones()).toHaveLength(2);
  });
});

describe("removeMilestone", () => {
  it("removes a milestone by id", () => {
    addMilestone(HERO_ID, "custom", "To remove", "");
    const milestones = loadMilestones(HERO_ID);
    const id = milestones[0]!.id;
    removeMilestone(id);
    expect(loadMilestones(HERO_ID)).toHaveLength(0);
  });

  it("is a no-op for unknown id", () => {
    addMilestone(HERO_ID, "custom", "Keep this", "");
    removeMilestone("nonexistent-id");
    expect(loadMilestones(HERO_ID)).toHaveLength(1);
  });
});

describe("milestoneIcon", () => {
  const cases: Array<[MilestoneType, string]> = [
    ["level", "⚔️"],
    ["item", "🛡️"],
    ["dungeon", "🏰"],
    ["talent", "✨"],
    ["custom", "📌"],
  ];

  it.each(cases)("returns correct icon for %s", (type, expected) => {
    expect(milestoneIcon(type)).toBe(expected);
  });
});

describe("formatMilestoneDate", () => {
  it("formats a valid ISO date string", () => {
    const result = formatMilestoneDate("2026-12-09T02:00:00.000Z");
    expect(result).toContain("2026");
    expect(result).toBeTruthy();
  });

  it("returns dash for invalid date", () => {
    expect(formatMilestoneDate("not-a-date")).toBe("—");
  });
});
