/**
 * Tests for global search helpers
 */
import { describe, expect, it } from "vitest";

import { scoreCandidate, searchCandidates, type SearchCandidate } from "./eclipse-search";

const CANDIDATES: SearchCandidate[] = [
  { id: "home", label: "Home", sublabel: "Command center", keywords: "home dashboard", type: "route" },
  { id: "heroes", label: "Heroes", sublabel: "Armory roster", keywords: "heroes armory", type: "route" },
  { id: "intel", label: "Intelligence", sublabel: "Talents gear", keywords: "talents gear builds", type: "route" },
  { id: "bis", label: "ForeverDB BiS", sublabel: "Best in slot", keywords: "bis foreverdb", type: "command" },
  { id: "sword-1001", label: "Sword of Test", sublabel: "ilvl 60 · One-Hand", keywords: "weapon sword", type: "item" },
];

describe("scoreCandidate", () => {
  it("returns 1 for empty query", () => {
    expect(scoreCandidate(CANDIDATES[0]!, "")).toBe(1);
  });

  it("scores exact label match highest (100)", () => {
    const score = scoreCandidate(CANDIDATES[1]!, "heroes");
    expect(score).toBe(100);
  });

  it("scores sublabel match lower than label (60)", () => {
    const score = scoreCandidate(CANDIDATES[1]!, "armory");
    expect(score).toBe(60);
  });

  it("returns 0 for no match", () => {
    expect(scoreCandidate(CANDIDATES[0]!, "xyzzy")).toBe(0);
  });

  it("matches keywords", () => {
    const score = scoreCandidate(CANDIDATES[2]!, "talents");
    expect(score).toBeGreaterThan(0);
  });

  it("is case-insensitive", () => {
    expect(scoreCandidate(CANDIDATES[0]!, "HOME")).toBe(100);
  });
});

describe("searchCandidates", () => {
  it("returns all candidates for empty query (up to limit)", () => {
    const results = searchCandidates(CANDIDATES, "");
    expect(results.length).toBe(CANDIDATES.length);
  });

  it("filters to matching candidates", () => {
    const results = searchCandidates(CANDIDATES, "home");
    expect(results.some((r) => r.id === "home")).toBe(true);
    expect(results.length).toBeLessThanOrEqual(CANDIDATES.length);
  });

  it("sorts by score descending", () => {
    const results = searchCandidates(CANDIDATES, "heroes");
    expect(results[0]!.id).toBe("heroes");
  });

  it("respects limit", () => {
    const results = searchCandidates(CANDIDATES, "", 2);
    expect(results.length).toBe(2);
  });

  it("returns empty for no matches", () => {
    const results = searchCandidates(CANDIDATES, "xyzzy-no-match");
    expect(results).toEqual([]);
  });

  it("finds ForeverDB BiS entry", () => {
    const results = searchCandidates(CANDIDATES, "bis");
    expect(results.some((r) => r.id === "bis")).toBe(true);
  });
});
