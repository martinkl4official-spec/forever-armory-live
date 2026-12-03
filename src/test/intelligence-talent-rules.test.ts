import { describe, expect, it } from "vitest";

import { loadTalentsForeverClass } from "@/lib/intelligence/providers/talents-forever";
import {
  removeRankCascading,
  totalPointsSpent,
  tryAddRank,
  validateTalentAllocation,
} from "@/lib/intelligence/talent-rules";
import { talentPointsForLevel } from "@/lib/intelligence/types";

describe("Intelligence talent rules", () => {
  it("gives 51 points at level 60", () => {
    expect(talentPointsForLevel(60)).toBe(51);
    expect(talentPointsForLevel(10)).toBe(1);
    expect(talentPointsForLevel(1)).toBe(0);
  });

  it("loads Forever mage trees from Talents Forever data", () => {
    const mage = loadTalentsForeverClass("mage");
    expect(mage.trees.length).toBeGreaterThanOrEqual(3);
    expect(mage.provenance.source).toBe("talentsforever");
    expect(mage.trees[0]?.talents.length).toBeGreaterThan(5);
  });

  it("rejects overspend and accepts a single legal rank", () => {
    const mage = loadTalentsForeverClass("mage");
    const first = mage.trees[0]?.talents.find((t) => t.row === 1);
    expect(first).toBeTruthy();
    const ok = tryAddRank(mage, {}, first!.key, 60);
    expect(ok).not.toBeNull();
    expect(totalPointsSpent(ok!)).toBe(1);

    const bloated: Record<string, number> = {};
    for (const tree of mage.trees) {
      for (const t of tree.talents) bloated[t.key] = t.max;
    }
    const bad = validateTalentAllocation(mage, bloated, 60);
    expect(bad.ok).toBe(false);
    expect(bad.issues.some((i) => i.code === "overspent")).toBe(true);
  });

  it("cascades removals when a prerequisite is undone", () => {
    const mage = loadTalentsForeverClass("mage");
    const withReq = mage.trees.flatMap((t) => t.talents).find((t) => t.req && t.row >= 2);
    if (!withReq?.req) return;
    const reqNode = mage.trees
      .flatMap((t) => t.talents)
      .find((t) => t.name.toLowerCase() === withReq.req!.toLowerCase());
    if (!reqNode) return;

    let alloc: Record<string, number> = {};
    // Spend enough for tier + max prereq if possible at 60
    for (let i = 0; i < reqNode.max; i++) {
      const next = tryAddRank(mage, alloc, reqNode.key, 60);
      if (!next) break;
      alloc = next;
    }
    // Fill lower tiers in same tree for unlock
    const sameTree = mage.trees[withReq.treeIndex]!.talents.filter((t) => t.row < withReq.row);
    for (const t of sameTree) {
      while ((alloc[t.key] ?? 0) < t.max) {
        const next = tryAddRank(mage, alloc, t.key, 60);
        if (!next) break;
        alloc = next;
      }
    }
    const invested = tryAddRank(mage, alloc, withReq.key, 60);
    if (!invested) return;
    alloc = invested;
    expect(alloc[withReq.key]).toBeGreaterThan(0);

    const after = removeRankCascading(mage, alloc, reqNode.key, 60);
    const check = validateTalentAllocation(mage, after, 60);
    expect(check.ok).toBe(true);
  });
});
