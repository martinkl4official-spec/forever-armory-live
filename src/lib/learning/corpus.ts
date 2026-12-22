import { FOREVER_CLASS_SLUGS, type ForeverClassSlug } from "@/lib/intelligence/types";

import druidFile from "../../data/learning/druid.json";
import hunterFile from "../../data/learning/hunter.json";
import mageFile from "../../data/learning/mage.json";
import paladinFile from "../../data/learning/paladin.json";
import priestFile from "../../data/learning/priest.json";
import rogueFile from "../../data/learning/rogue.json";
import shamanFile from "../../data/learning/shaman.json";
import warlockFile from "../../data/learning/warlock.json";
import warriorFile from "../../data/learning/warrior.json";
import { normalizeLearningClass, type RawLearningClassFile } from "./normalize";
import type { LearningClassData } from "./types";

const FILES: Record<ForeverClassSlug, RawLearningClassFile> = {
  warrior: warriorFile as RawLearningClassFile,
  paladin: paladinFile as RawLearningClassFile,
  hunter: hunterFile as RawLearningClassFile,
  rogue: rogueFile as RawLearningClassFile,
  priest: priestFile as RawLearningClassFile,
  shaman: shamanFile as RawLearningClassFile,
  mage: mageFile as RawLearningClassFile,
  warlock: warlockFile as RawLearningClassFile,
  druid: druidFile as RawLearningClassFile,
};

const CLASSES: Record<ForeverClassSlug, LearningClassData> = {
  warrior: normalizeLearningClass(FILES.warrior),
  paladin: normalizeLearningClass(FILES.paladin),
  hunter: normalizeLearningClass(FILES.hunter),
  rogue: normalizeLearningClass(FILES.rogue),
  priest: normalizeLearningClass(FILES.priest),
  shaman: normalizeLearningClass(FILES.shaman),
  mage: normalizeLearningClass(FILES.mage),
  warlock: normalizeLearningClass(FILES.warlock),
  druid: normalizeLearningClass(FILES.druid),
};

export function coveredLearningClasses(): ForeverClassSlug[] {
  return FOREVER_CLASS_SLUGS.filter((slug) => CLASSES[slug]);
}

export function hasLearningCorpus(classSlug: ForeverClassSlug): boolean {
  return Boolean(CLASSES[classSlug]);
}

export function loadLearningClass(classSlug: ForeverClassSlug): LearningClassData | null {
  return CLASSES[classSlug] ?? null;
}
