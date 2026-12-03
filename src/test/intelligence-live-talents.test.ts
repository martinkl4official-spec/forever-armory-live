import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  diffAllocations,
  mapLiveToAllocation,
  treeDistribution,
  treeDistributionFromKeys,
} from "@/lib/intelligence/live-talents";
import { parseForeverSpecializations } from "@/lib/intelligence/providers/blizzard-talents";
import { loadTalentsForeverClass } from "@/lib/intelligence/providers/talents-forever";
import { validateTalentAllocation } from "@/lib/intelligence/talent-rules";

const fixture = JSON.parse(
  readFileSync(
    resolve(__dirname, "../../research/intelligence-v4/poc/12-specializations-haal-jotunhain.json"),
    "utf8",
  ),
);

describe("Blizzard Forever specializations", () => {
  it("parses specialization_groups[].specializations[] with talent_rank", () => {
    const parsed = parseForeverSpecializations(fixture);
    expect(parsed.talents.length).toBeGreaterThan(0);
    const bm = parsed.trees.find((t) => t.name === "Beast Mastery");
    expect(bm?.spentPoints).toBe(31);
    expect(parsed.activeSpecName).toBe("Beast Mastery");
    const summed = parsed.talents
      .filter((t) => t.treeName === "Beast Mastery")
      .reduce((s, t) => s + t.rank, 0);
    expect(summed).toBe(31);
  });

  it("treats a group with no spent points as empty, not as parsing failure", () => {
    const parsed = parseForeverSpecializations({
      specialization_groups: [
        { is_active: true, specializations: [{ specialization_name: "Fire", spent_points: 0 }] },
      ],
    });
    expect(parsed.talents).toHaveLength(0);
    expect(parsed.trees[0]?.spentPoints).toBe(0);
    expect(parsed.activeSpecName).toBeUndefined();
  });

  it("maps live hunter talents onto a legal Talents Forever allocation", () => {
    const hunter = loadTalentsForeverClass("hunter");
    const parsed = parseForeverSpecializations(fixture);
    const mapped = mapLiveToAllocation(hunter, parsed);
    expect(mapped.unmatched).toEqual([]);
    const spent = parsed.trees.reduce((s, t) => s + t.spentPoints, 0);
    expect(treeDistribution(hunter, mapped.allocation).reduce((a, b) => a + b, 0)).toBe(spent);
    expect(validateTalentAllocation(hunter, mapped.allocation, 60).ok).toBe(true);
  });

  it("diffs and distributes allocations", () => {
    const hunter = loadTalentsForeverClass("hunter");
    const mapped = mapLiveToAllocation(hunter, parseForeverSpecializations(fixture));
    expect(diffAllocations(hunter, mapped.allocation, mapped.allocation)).toHaveLength(0);
    expect(diffAllocations(hunter, mapped.allocation, {}).length).toBe(
      Object.keys(mapped.allocation).length,
    );
    expect(treeDistributionFromKeys(mapped.allocation)).toEqual(
      treeDistribution(hunter, mapped.allocation),
    );
  });
});
