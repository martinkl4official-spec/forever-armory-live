/**
 * Global search helpers — fuzzy scoring for roster + command palette.
 */

export interface SearchCandidate {
  id: string;
  label: string;
  sublabel?: string | undefined;
  keywords?: string | undefined;
  type: "hero" | "route" | "item" | "command";
}

/** Score a candidate against a query string (0 = no match, >0 = match, higher = better) */
export function scoreCandidate(candidate: SearchCandidate, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const haystack = [
    candidate.label,
    candidate.sublabel ?? "",
    candidate.keywords ?? "",
  ]
    .join(" ")
    .toLowerCase();

  if (haystack.includes(q)) {
    // Exact match in label scores highest
    if (candidate.label.toLowerCase().includes(q)) return 100;
    return 60;
  }

  // Fuzzy: all query chars in order
  let hi = 0;
  let score = 0;
  for (const ch of q) {
    const idx = haystack.indexOf(ch, hi);
    if (idx === -1) return 0;
    hi = idx + 1;
    score++;
  }
  return score;
}

/** Filter and sort candidates by score */
export function searchCandidates(
  candidates: SearchCandidate[],
  query: string,
  limit = 10,
): SearchCandidate[] {
  if (!query.trim()) return candidates.slice(0, limit);

  return candidates
    .map((c) => ({ c, score: scoreCandidate(c, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ c }) => c);
}
