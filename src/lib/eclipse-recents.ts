const KEY = "fa-eclipse-recent-lookups";
const MAX = 8;

export type RecentLookup = {
  first: string;
  last: string;
  at: string;
};

export function loadRecentLookups(): RecentLookup[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentLookup[];
    return Array.isArray(parsed) ? parsed.slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function pushRecentLookup(first: string, last: string): RecentLookup[] {
  const next: RecentLookup = {
    first: first.trim(),
    last: last.trim(),
    at: new Date().toISOString(),
  };
  if (!next.first || !next.last) return loadRecentLookups();
  const prev = loadRecentLookups().filter(
    (r) =>
      !(
        r.first.toLowerCase() === next.first.toLowerCase() &&
        r.last.toLowerCase() === next.last.toLowerCase()
      ),
  );
  const list = [next, ...prev].slice(0, MAX);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
  return list;
}
