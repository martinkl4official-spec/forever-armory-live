import { normalizeAllocation } from "./talent-rules";
import type {
  LiveSpecializationSnapshot,
  TalentAllocation,
  TalentClassData,
  TalentNodeDef,
} from "./types";

export interface LiveMappingResult {
  allocation: TalentAllocation;
  matched: number;
  unmatched: string[];
}

const norm = (s: string) => s.trim().toLowerCase();

/** Map Blizzard live ranks onto Talents Forever node keys (tree + name, then name only). */
export function mapLiveToAllocation(
  data: TalentClassData,
  live: Pick<LiveSpecializationSnapshot, "talents">,
): LiveMappingResult {
  const byTreeName = new Map<string, TalentNodeDef>();
  const byName = new Map<string, TalentNodeDef[]>();
  for (const tree of data.trees) {
    for (const node of tree.talents) {
      byTreeName.set(`${norm(tree.name)}|${norm(node.name)}`, node);
      const list = byName.get(norm(node.name)) ?? [];
      list.push(node);
      byName.set(norm(node.name), list);
    }
  }

  const raw: TalentAllocation = {};
  const unmatched: string[] = [];
  let matched = 0;
  for (const t of live.talents) {
    const node =
      (t.treeName ? byTreeName.get(`${norm(t.treeName)}|${norm(t.name)}`) : undefined) ??
      (byName.get(norm(t.name))?.length === 1 ? byName.get(norm(t.name))![0] : undefined);
    if (!node) {
      unmatched.push(t.name);
      continue;
    }
    raw[node.key] = Math.max(raw[node.key] ?? 0, t.rank);
    matched++;
  }
  return { allocation: normalizeAllocation(data, raw), matched, unmatched };
}

export interface AllocationDiffRow {
  node: TalentNodeDef;
  left: number;
  right: number;
}

/** Rows where two allocations differ, in tree/row/col order. */
export function diffAllocations(
  data: TalentClassData,
  left: TalentAllocation,
  right: TalentAllocation,
): AllocationDiffRow[] {
  const rows: AllocationDiffRow[] = [];
  for (const tree of data.trees) {
    const sorted = [...tree.talents].sort((a, b) => a.row - b.row || a.col - b.col);
    for (const node of sorted) {
      const l = left[node.key] ?? 0;
      const r = right[node.key] ?? 0;
      if (l !== r) rows.push({ node, left: l, right: r });
    }
  }
  return rows;
}

/** Points per tree, in tree order — e.g. [31, 2, 0]. */
export function treeDistribution(data: TalentClassData, alloc: TalentAllocation): number[] {
  return data.trees.map((tree) =>
    tree.talents.reduce((sum, node) => sum + (alloc[node.key] ?? 0), 0),
  );
}

/** Same as treeDistribution but from stored keys only (`treeIndex:row:col:name`). */
export function treeDistributionFromKeys(alloc: TalentAllocation, treeCount = 3): number[] {
  const out = Array.from({ length: treeCount }, () => 0);
  for (const [key, ranks] of Object.entries(alloc)) {
    const idx = Number(key.split(":")[0]);
    if (Number.isInteger(idx) && idx >= 0 && idx < treeCount) out[idx] = (out[idx] ?? 0) + ranks;
  }
  return out;
}
