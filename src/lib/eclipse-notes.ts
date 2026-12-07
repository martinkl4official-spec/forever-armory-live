const NOTES_KEY = "fa-eclipse-hero-notes";

type NotesMap = Record<string, string>;

function readAll(): NotesMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: NotesMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "string" && v.trim()) out[k] = v.slice(0, 2000);
    }
    return out;
  } catch {
    return {};
  }
}

export function loadHeroNote(heroId: string): string {
  return readAll()[heroId] ?? "";
}

export function saveHeroNote(heroId: string, note: string): string {
  const all = readAll();
  const trimmed = note.trim().slice(0, 2000);
  if (!trimmed) delete all[heroId];
  else all[heroId] = trimmed;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(NOTES_KEY, JSON.stringify(all));
    } catch {
      /* private mode */
    }
  }
  return trimmed;
}
