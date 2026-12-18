import type { ForeverClassSlug } from "@/lib/intelligence/types";

/** How the export says a rank is learned, when it says anything beyond the normal spellbook. */
export type LearningLearnTag = "talent" | "portal" | "tome" | "untrained" | "quest";

/** One spell rank. Null means the local corpus does not have that field. */
export interface LearningRank {
  /** Null when the spell is unranked in the source, which is known, not missing. */
  rank: string | null;
  level: number | null;
  spellId: number;
  description: string | null;
  school: string | null;
  cost: string | null;
  range: string | null;
  castTime: string | null;
  cooldown: string | null;
  spellPower: string | null;
  icon: string | null;
  learnTag: LearningLearnTag | null;
  /** Tooltip rows that did not fit cost, range, cast, or cooldown. */
  extra: string[] | null;
  sourceNote: string | null;
}

export interface LearningAbility {
  id: string;
  name: string;
  line: string | null;
  /** True when the export's talent list or nt=3 flag marks the ability. */
  talentGranted: boolean;
  /** Editorial coaching. Null until a reviewed note exists. Kept off the source tooltip. */
  whenUseful: string | null;
  ranks: LearningRank[];
}

export interface LearningClassData {
  classSlug: ForeverClassSlug;
  className: string;
  /** Class role / resource overview. Null until reviewed local copy exists. */
  role: string | null;
  checked: string;
  gameBuild: string;
  sourceUrl: string;
  license: string;
  attribution: string;
  coverageNote: string;
  coverageGaps: string[];
  abilities: LearningAbility[];
}
