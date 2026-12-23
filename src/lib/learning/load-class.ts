import { FOREVER_CLASS_SLUGS, type ForeverClassSlug } from "@/lib/intelligence/types";

import { normalizeLearningClass, type RawLearningClassFile } from "./normalize";
import type { LearningClassData } from "./types";

const loaders: Record<ForeverClassSlug, () => Promise<{ default: unknown }>> = {
  warrior: () => import("../../data/learning/warrior.json"),
  paladin: () => import("../../data/learning/paladin.json"),
  hunter: () => import("../../data/learning/hunter.json"),
  rogue: () => import("../../data/learning/rogue.json"),
  priest: () => import("../../data/learning/priest.json"),
  shaman: () => import("../../data/learning/shaman.json"),
  mage: () => import("../../data/learning/mage.json"),
  warlock: () => import("../../data/learning/warlock.json"),
  druid: () => import("../../data/learning/druid.json"),
};

/** Load one checked-in class spellbook. Other classes stay out of this request. */
export async function loadLearningClassAsync(
  classSlug: ForeverClassSlug,
): Promise<LearningClassData | null> {
  if (!(FOREVER_CLASS_SLUGS as readonly string[]).includes(classSlug)) return null;
  const loaded = await loaders[classSlug]();
  return normalizeLearningClass(loaded.default as RawLearningClassFile);
}
