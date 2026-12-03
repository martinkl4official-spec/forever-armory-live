import type {
  TalentAllocation,
  TalentClassData,
  TalentNodeDef,
  TalentValidationIssue,
  TalentValidationResult,
} from "./types";
import { talentPointsForLevel } from "./types";

function nodeMap(data: TalentClassData): Map<string, TalentNodeDef> {
  const map = new Map<string, TalentNodeDef>();
  for (const tree of data.trees) {
    for (const t of tree.talents) map.set(t.key, t);
  }
  return map;
}

function nameToKey(data: TalentClassData): Map<string, string> {
  const map = new Map<string, string>();
  for (const tree of data.trees) {
    for (const t of tree.talents) map.set(t.name.toLowerCase(), t.key);
  }
  return map;
}

function pointsInTree(data: TalentClassData, treeIndex: number, alloc: TalentAllocation): number {
  let sum = 0;
  const tree = data.trees[treeIndex];
  if (!tree) return 0;
  for (const t of tree.talents) sum += Math.max(0, alloc[t.key] ?? 0);
  return sum;
}

function pointsInTreeBeforeRow(
  data: TalentClassData,
  treeIndex: number,
  row: number,
  alloc: TalentAllocation,
): number {
  let sum = 0;
  const tree = data.trees[treeIndex];
  if (!tree) return 0;
  for (const t of tree.talents) {
    if (t.row < row) sum += Math.max(0, alloc[t.key] ?? 0);
  }
  return sum;
}

/** Tier gate: Forever/Classic uses 5 points per preceding tier (row). */
function tierUnlocked(data: TalentClassData, node: TalentNodeDef, alloc: TalentAllocation): boolean {
  if (node.row <= 1) return true;
  const needed = (node.row - 1) * 5;
  return pointsInTreeBeforeRow(data, node.treeIndex, node.row, alloc) >= needed;
}

function prereqSatisfied(
  data: TalentClassData,
  node: TalentNodeDef,
  alloc: TalentAllocation,
  byName: Map<string, string>,
): boolean {
  if (!node.req) return true;
  const reqKey = byName.get(node.req.toLowerCase());
  if (!reqKey) return true; // unknown req name — do not hard-fail import quirks
  const reqNode = nodeMap(data).get(reqKey);
  const have = alloc[reqKey] ?? 0;
  const need = reqNode ? reqNode.max : 1;
  return have >= need;
}

export function normalizeAllocation(
  data: TalentClassData,
  raw: TalentAllocation,
): TalentAllocation {
  const nodes = nodeMap(data);
  const next: TalentAllocation = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!nodes.has(key)) continue;
    const max = nodes.get(key)!.max;
    const n = Math.floor(Number(value));
    if (!Number.isFinite(n) || n <= 0) continue;
    next[key] = Math.min(max, n);
  }
  return next;
}

export function totalPointsSpent(alloc: TalentAllocation): number {
  let sum = 0;
  for (const v of Object.values(alloc)) sum += Math.max(0, v);
  return sum;
}

/**
 * Validate a Forever talent allocation.
 * Removing a prerequisite (or violating tier spend) yields issues — caller should reject saves.
 */
export function validateTalentAllocation(
  data: TalentClassData,
  raw: TalentAllocation,
  level: number,
): TalentValidationResult {
  const alloc = normalizeAllocation(data, raw);
  const nodes = nodeMap(data);
  const byName = nameToKey(data);
  const available = talentPointsForLevel(level);
  const spent = totalPointsSpent(alloc);
  const issues: TalentValidationIssue[] = [];

  if (spent > available) {
    issues.push({
      code: "overspent",
      message: `Spent ${spent} points but only ${available} are available at level ${level}.`,
    });
  }

  for (const [key, ranks] of Object.entries(alloc)) {
    const node = nodes.get(key);
    if (!node) {
      issues.push({ code: "unknown_talent", message: `Unknown talent ${key}.`, talentKey: key });
      continue;
    }
    if (ranks > node.max) {
      issues.push({
        code: "over_rank",
        message: `${node.name} max rank is ${node.max}.`,
        talentKey: key,
      });
    }
    if (ranks > 0 && !tierUnlocked(data, node, alloc)) {
      issues.push({
        code: "tier_locked",
        message: `${node.name} requires ${(node.row - 1) * 5} points in ${node.treeName} before row ${node.row}.`,
        talentKey: key,
      });
    }
    if (ranks > 0 && !prereqSatisfied(data, node, alloc, byName)) {
      issues.push({
        code: "prereq",
        message: `${node.name} requires ${node.req}.`,
        talentKey: key,
      });
    }
  }

  // Orphan check: if A requires B and A has points, B must be maxed — already covered.
  // Also: points in a higher tier without lower tier spend — covered by tierUnlocked.

  return {
    ok: issues.length === 0,
    pointsSpent: spent,
    pointsAvailable: available,
    issues,
  };
}

/** Try to add one rank; returns new allocation or null if illegal. */
export function tryAddRank(
  data: TalentClassData,
  alloc: TalentAllocation,
  talentKey: string,
  level: number,
): TalentAllocation | null {
  const nodes = nodeMap(data);
  const node = nodes.get(talentKey);
  if (!node) return null;
  const current = alloc[talentKey] ?? 0;
  if (current >= node.max) return null;
  const next = { ...alloc, [talentKey]: current + 1 };
  const result = validateTalentAllocation(data, next, level);
  return result.ok ? normalizeAllocation(data, next) : null;
}

/**
 * Remove one rank. If dependents would break, strip dependent ranks until valid
 * (or fail if still invalid).
 */
export function removeRankCascading(
  data: TalentClassData,
  alloc: TalentAllocation,
  talentKey: string,
  level: number,
): TalentAllocation {
  const nodes = nodeMap(data);
  const node = nodes.get(talentKey);
  if (!node) return alloc;
  const current = alloc[talentKey] ?? 0;
  if (current <= 0) return alloc;

  let next: TalentAllocation = { ...alloc, [talentKey]: current - 1 };
  if (next[talentKey] === 0) {
    const { [talentKey]: _, ...rest } = next;
    next = rest;
  }

  // Iteratively clear dependents that break validation.
  for (let guard = 0; guard < 64; guard++) {
    const result = validateTalentAllocation(data, next, level);
    if (result.ok) return normalizeAllocation(data, next);
    const broken = result.issues.filter(
      (i) => (i.code === "prereq" || i.code === "tier_locked") && i.talentKey,
    );
    if (broken.length === 0) {
      // overspent etc. — just return normalized best-effort after force clear of this key path
      break;
    }
    for (const issue of broken) {
      const k = issue.talentKey!;
      const r = next[k] ?? 0;
      if (r <= 1) {
        const { [k]: __, ...rest } = next;
        next = rest;
      } else {
        next = { ...next, [k]: r - 1 };
      }
    }
  }
  return normalizeAllocation(data, next);
}

export function canInvest(
  data: TalentClassData,
  alloc: TalentAllocation,
  talentKey: string,
  level: number,
): boolean {
  return tryAddRank(data, alloc, talentKey, level) !== null;
}
