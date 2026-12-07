const PINS_KEY = "fa-eclipse-pinned-heroes";

export function loadPinnedHeroIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PINS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string").slice(0, 24);
  } catch {
    return [];
  }
}

export function isHeroPinned(heroId: string): boolean {
  return loadPinnedHeroIds().includes(heroId);
}

export function togglePinnedHero(heroId: string): string[] {
  const current = loadPinnedHeroIds();
  const next = current.includes(heroId)
    ? current.filter((id) => id !== heroId)
    : [heroId, ...current].slice(0, 24);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PINS_KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  }
  return next;
}

/** Stable sort: pinned first, then keep relative order. */
export function sortHeroesByPins<T extends { id: string }>(heroes: T[], pinnedIds: string[]): T[] {
  const rank = new Map(pinnedIds.map((id, i) => [id, i]));
  return [...heroes].sort((a, b) => {
    const pa = rank.has(a.id) ? rank.get(a.id)! : Number.POSITIVE_INFINITY;
    const pb = rank.has(b.id) ? rank.get(b.id)! : Number.POSITIVE_INFINITY;
    if (pa !== pb) return pa - pb;
    return 0;
  });
}
