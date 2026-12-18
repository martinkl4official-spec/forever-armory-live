import { classNameToSlug, type ForeverClassSlug } from "@/lib/intelligence/types";

import type { LearningAbility, LearningRank } from "./types";

export type LearningLevelView = "mine" | "all";

export interface LearningListItem {
  ability: LearningAbility;
  ranks: LearningRank[];
  /** Set when a direct spell link keeps a rank that the level filter would hide. */
  linkNote: "above-level" | "level-unavailable" | null;
}

export function resolveLearningClass(
  classParam: ForeverClassSlug | undefined,
  heroClassName: string | null | undefined,
): ForeverClassSlug {
  if (classParam) return classParam;
  if (heroClassName) {
    const slug = classNameToSlug(heroClassName);
    if (slug) return slug;
  }
  return "hunter";
}

export function findLearningTarget(
  abilities: readonly LearningAbility[],
  spell: string | undefined,
): { ability: LearningAbility; rank: LearningRank | null } | null {
  if (!spell) return null;
  const byId = abilities.find((ability) => ability.id === spell);
  if (byId) return { ability: byId, rank: null };
  if (!/^\d+$/.test(spell)) return null;
  const spellId = Number(spell);
  for (const ability of abilities) {
    const rank = ability.ranks.find((item) => item.spellId === spellId);
    if (rank) return { ability, rank };
  }
  return null;
}

function learnedAt(rank: LearningRank, heroLevel: number): boolean {
  return rank.level != null && rank.level <= heroLevel;
}

export function filterLearningAbilities(
  abilities: readonly LearningAbility[],
  options: {
    search: string;
    view: LearningLevelView;
    heroLevel: number | null;
    spell: string | undefined;
  },
): LearningListItem[] {
  const search = options.search.trim().toLowerCase();
  const target = findLearningTarget(abilities, options.spell);
  const filterByLevel = options.view === "mine" && options.heroLevel != null;
  const items: LearningListItem[] = [];

  for (const ability of abilities) {
    if (search && !ability.name.toLowerCase().includes(search)) continue;
    const linked = target?.ability.id === ability.id;
    if (!filterByLevel) {
      items.push({ ability, ranks: ability.ranks, linkNote: null });
      continue;
    }
    const heroLevel = options.heroLevel as number;
    const learned = ability.ranks.filter((rank) => learnedAt(rank, heroLevel));
    const linkedRank = linked ? target.rank : null;
    if (linkedRank && !learnedAt(linkedRank, heroLevel)) {
      const ranks = ability.ranks.filter((rank) => learnedAt(rank, heroLevel) || rank.spellId === linkedRank.spellId);
      items.push({
        ability,
        ranks,
        linkNote: linkedRank.level == null ? "level-unavailable" : "above-level",
      });
      continue;
    }
    if (learned.length === 0) {
      if (linked) items.push({ ability, ranks: [], linkNote: null });
      continue;
    }
    items.push({ ability, ranks: learned, linkNote: null });
  }

  return items;
}

export function learningPath(search: {
  hero?: string | null | undefined;
  classSlug?: ForeverClassSlug | null | undefined;
  spell?: string | null | undefined;
}): string {
  const params = new URLSearchParams();
  if (search.hero) params.set("hero", search.hero);
  if (search.classSlug) params.set("class", search.classSlug);
  if (search.spell) params.set("spell", search.spell);
  const query = params.toString();
  return query ? `/app/learning?${query}` : "/app/learning";
}
