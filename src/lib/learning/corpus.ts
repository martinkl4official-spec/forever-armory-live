import { FOREVER_CLASS_SLUGS, type ForeverClassSlug } from "@/lib/intelligence/types";

import druidFile from "../../data/learning/druid.json";
import editorialFile from "../../data/learning/editorial.json";
import hunterFile from "../../data/learning/hunter.json";
import mageFile from "../../data/learning/mage.json";
import paladinFile from "../../data/learning/paladin.json";
import priestFile from "../../data/learning/priest.json";
import rogueFile from "../../data/learning/rogue.json";
import shamanFile from "../../data/learning/shaman.json";
import warlockFile from "../../data/learning/warlock.json";
import warriorFile from "../../data/learning/warrior.json";
import type { LearningAbility, LearningClassData, LearningLearnTag, LearningRank } from "./types";

const LEARN_TAGS: readonly LearningLearnTag[] = ["talent", "portal", "tome", "untrained", "quest"];

interface RawRank {
  rank?: string | null;
  level?: number | null;
  spellId?: number;
  description?: string | null;
  school?: string | null;
  cost?: string | null;
  range?: string | null;
  castTime?: string | null;
  cooldown?: string | null;
  spellPower?: string | null;
  icon?: string | null;
  learnTag?: string | null;
  extra?: string[] | null;
  sourceNote?: string | null;
}

interface RawAbility {
  id?: string;
  name?: string;
  line?: string | null;
  talentGranted?: boolean;
  whenUseful?: string | null;
  ranks?: RawRank[];
}

interface RawClassFile {
  classSlug?: string;
  className?: string;
  role?: string | null;
  checked?: string;
  gameBuild?: string;
  sourceUrl?: string;
  license?: string;
  attribution?: string;
  coverageNote?: string;
  coverageGaps?: string[];
  abilities?: RawAbility[];
}

interface EditorialClass {
  role?: string;
  whenUseful?: Record<string, string>;
}

const FILES: Record<ForeverClassSlug, RawClassFile> = {
  warrior: warriorFile as RawClassFile,
  paladin: paladinFile as RawClassFile,
  hunter: hunterFile as RawClassFile,
  rogue: rogueFile as RawClassFile,
  priest: priestFile as RawClassFile,
  shaman: shamanFile as RawClassFile,
  mage: mageFile as RawClassFile,
  warlock: warlockFile as RawClassFile,
  druid: druidFile as RawClassFile,
};

const EDITORIAL = editorialFile as Record<string, EditorialClass>;

function textOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
}

function levelOrNull(value: number | null | undefined, label: string): number | null {
  if (value == null) return null;
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`Learning corpus has an invalid level for ${label}`);
  }
  return value;
}

function learnTagOrNull(value: string | null | undefined, label: string): LearningLearnTag | null {
  if (value == null || value.trim() === "") return null;
  if ((LEARN_TAGS as readonly string[]).includes(value)) return value as LearningLearnTag;
  throw new Error(`Learning corpus has an invalid learn tag for ${label}`);
}

function extraOrNull(value: string[] | null | undefined, label: string): string[] | null {
  if (value == null) return null;
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item.trim())) {
    throw new Error(`Learning corpus has invalid tooltip extra for ${label}`);
  }
  return value.map((item) => item.trim());
}

function normalizeRank(abilityName: string, raw: RawRank, index: number): LearningRank {
  const label = `${abilityName} rank ${index + 1}`;
  if (!Number.isInteger(raw.spellId) || (raw.spellId ?? 0) <= 0) {
    throw new Error(`Learning corpus is missing a spell id for ${label}`);
  }
  return {
    rank: textOrNull(raw.rank),
    level: levelOrNull(raw.level, label),
    spellId: raw.spellId as number,
    description: textOrNull(raw.description),
    school: textOrNull(raw.school),
    cost: textOrNull(raw.cost),
    range: textOrNull(raw.range),
    castTime: textOrNull(raw.castTime),
    cooldown: textOrNull(raw.cooldown),
    spellPower: textOrNull(raw.spellPower),
    icon: textOrNull(raw.icon),
    learnTag: learnTagOrNull(raw.learnTag, label),
    extra: extraOrNull(raw.extra, label),
    sourceNote: textOrNull(raw.sourceNote),
  };
}

function normalizeAbility(raw: RawAbility, notes: Record<string, string> | undefined): LearningAbility {
  const name = raw.name?.trim() ?? "";
  const id = raw.id?.trim() ?? "";
  if (!name || !id) throw new Error("Learning corpus ability is missing a name or id");
  if (typeof raw.talentGranted !== "boolean") {
    throw new Error(`Learning corpus ability ${name} is missing talentGranted`);
  }
  const ranks = raw.ranks ?? [];
  if (ranks.length === 0) throw new Error(`Learning corpus ability ${name} has no ranks`);
  return {
    id,
    name,
    line: textOrNull(raw.line),
    talentGranted: raw.talentGranted,
    whenUseful: textOrNull(notes?.[id]),
    ranks: ranks.map((rank, index) => normalizeRank(name, rank, index)),
  };
}

function normalizeClass(raw: RawClassFile): LearningClassData {
  const classSlug = raw.classSlug?.trim() ?? "";
  if (!(FOREVER_CLASS_SLUGS as readonly string[]).includes(classSlug)) {
    throw new Error(`Learning corpus file has an unknown class (${classSlug || "missing class"})`);
  }
  const slug = classSlug as ForeverClassSlug;
  const editorial = EDITORIAL[slug];
  const notes = editorial?.whenUseful;
  if (notes) {
    const known = new Set((raw.abilities ?? []).map((ability) => ability.id));
    for (const id of Object.keys(notes)) {
      if (!known.has(id)) throw new Error(`Editorial note ${slug}.${id} does not match a local ability`);
    }
  }
  const abilities = (raw.abilities ?? []).map((ability) => normalizeAbility(ability, notes));
  const ids = new Set<string>();
  const spellIds = new Set<number>();
  for (const ability of abilities) {
    if (ids.has(ability.id)) throw new Error(`Duplicate learning ability id ${ability.id}`);
    ids.add(ability.id);
    for (const rank of ability.ranks) {
      if (spellIds.has(rank.spellId)) throw new Error(`Duplicate learning spell id ${rank.spellId} in ${slug}`);
      spellIds.add(rank.spellId);
    }
  }
  if (!Array.isArray(raw.coverageGaps) || raw.coverageGaps.some((gap) => typeof gap !== "string")) {
    throw new Error(`Learning corpus ${slug} is missing coverage gaps`);
  }
  return {
    classSlug: slug,
    className: raw.className?.trim() || slug,
    role: textOrNull(editorial?.role),
    checked: raw.checked?.trim() || "unavailable",
    gameBuild: raw.gameBuild?.trim() || "unavailable",
    sourceUrl: raw.sourceUrl?.trim() || `https://talentsforever.com/export/${slug}.json`,
    license: raw.license?.trim() || "CC BY 4.0",
    attribution: raw.attribution?.trim() || "Spell data from Talents Forever, licensed CC BY 4.0.",
    coverageNote: raw.coverageNote?.trim() || "Local spell coverage is incomplete.",
    coverageGaps: raw.coverageGaps.map((gap) => gap.trim()).filter(Boolean),
    abilities,
  };
}

const CLASSES: Record<ForeverClassSlug, LearningClassData> = {
  warrior: normalizeClass(FILES.warrior),
  paladin: normalizeClass(FILES.paladin),
  hunter: normalizeClass(FILES.hunter),
  rogue: normalizeClass(FILES.rogue),
  priest: normalizeClass(FILES.priest),
  shaman: normalizeClass(FILES.shaman),
  mage: normalizeClass(FILES.mage),
  warlock: normalizeClass(FILES.warlock),
  druid: normalizeClass(FILES.druid),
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
