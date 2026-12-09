/**
 * Personal Journey — hero milestone tracking.
 * Milestones are user-created achievements stored in localStorage.
 */

export type MilestoneType = "level" | "item" | "dungeon" | "talent" | "custom";

export interface Milestone {
  id: string;
  heroId: string;
  type: MilestoneType;
  title: string;
  detail: string;
  achievedAt: string;
}

const KEY = "fa-eclipse-journey-v1";
const MAX = 200;

function genId(): string {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadMilestones(heroId?: string): Milestone[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Milestone[];
    return heroId ? all.filter((m) => m.heroId === heroId) : all;
  } catch {
    return [];
  }
}

export function addMilestone(
  heroId: string,
  type: MilestoneType,
  title: string,
  detail: string,
): Milestone[] {
  try {
    const all = loadMilestones();
    const milestone: Milestone = {
      id: genId(),
      heroId,
      type,
      title,
      detail,
      achievedAt: new Date().toISOString(),
    };
    const updated = [milestone, ...all].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(updated));
    return updated.filter((m) => m.heroId === heroId);
  } catch {
    return [];
  }
}

export function removeMilestone(id: string): void {
  try {
    const all = loadMilestones().filter((m) => m.id !== id);
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function milestoneIcon(type: MilestoneType): string {
  switch (type) {
    case "level": return "⚔️";
    case "item": return "🛡️";
    case "dungeon": return "🏰";
    case "talent": return "✨";
    default: return "📌";
  }
}

export function formatMilestoneDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
}
