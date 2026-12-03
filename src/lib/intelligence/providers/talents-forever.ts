import type {
  ForeverClassSlug,
  TalentClassData,
  TalentNodeDef,
  TalentTreeDef,
} from "../types";
import { FOREVER_CLASS_SLUGS } from "../types";

import druid from "../../../data/talents-forever/druid.json";
import hunter from "../../../data/talents-forever/hunter.json";
import mage from "../../../data/talents-forever/mage.json";
import paladin from "../../../data/talents-forever/paladin.json";
import priest from "../../../data/talents-forever/priest.json";
import rogue from "../../../data/talents-forever/rogue.json";
import shaman from "../../../data/talents-forever/shaman.json";
import warlock from "../../../data/talents-forever/warlock.json";
import warrior from "../../../data/talents-forever/warrior.json";

interface RawTalent {
  name: string;
  max: number;
  row: number;
  col: number;
  icon?: string;
  desc?: string[];
  req?: string;
  passive?: boolean;
}

interface RawTree {
  name: string;
  icon?: string;
  talents?: RawTalent[];
}

interface RawClassFile {
  class?: string;
  generated?: string;
  talents?: {
    trees?: RawTree[];
  };
}

const RAW: Record<ForeverClassSlug, RawClassFile> = {
  warrior: warrior as RawClassFile,
  paladin: paladin as RawClassFile,
  hunter: hunter as RawClassFile,
  rogue: rogue as RawClassFile,
  priest: priest as RawClassFile,
  shaman: shaman as RawClassFile,
  mage: mage as RawClassFile,
  warlock: warlock as RawClassFile,
  druid: druid as RawClassFile,
};

const cache = new Map<ForeverClassSlug, TalentClassData>();

function talentKey(treeIndex: number, t: RawTalent): string {
  return `${treeIndex}:${t.row}:${t.col}:${t.name}`;
}

function normalize(classSlug: ForeverClassSlug, raw: RawClassFile): TalentClassData {
  const treesRaw = raw.talents?.trees ?? [];
  const trees: TalentTreeDef[] = treesRaw.map((tree, treeIndex) => {
    const talents: TalentNodeDef[] = (tree.talents ?? []).map((t) => {
      const node: TalentNodeDef = {
        key: talentKey(treeIndex, t),
        name: t.name,
        treeIndex,
        treeName: tree.name,
        row: t.row,
        col: t.col,
        max: t.max,
        desc: Array.isArray(t.desc) ? t.desc.map(String) : [],
      };
      if (t.req) node.req = t.req;
      if (t.icon) node.icon = t.icon;
      if (t.passive) node.passive = true;
      return node;
    });
    const def: TalentTreeDef = { name: tree.name, talents };
    if (tree.icon) def.icon = tree.icon;
    return def;
  });

  return {
    classSlug,
    className: raw.class ?? classSlug,
    generated: raw.generated,
    trees,
    provenance: {
      source: "talentsforever",
      sourceUrl: `https://talentsforever.com/export/${classSlug}.json`,
      license: "CC BY 4.0",
      gameBuild: raw.generated,
      retrievedAt: new Date().toISOString(),
      confidence: "verified",
      attributionHtml:
        'Talent data from <a href="https://talentsforever.com">Talents Forever</a> (CC BY 4.0). Game text © Blizzard Entertainment.',
    },
  };
}

export function loadTalentsForeverClass(classSlug: ForeverClassSlug): TalentClassData {
  const hit = cache.get(classSlug);
  if (hit) return hit;
  const data = normalize(classSlug, RAW[classSlug]);
  cache.set(classSlug, data);
  return data;
}

export function listTalentsForeverClasses(): ForeverClassSlug[] {
  return [...FOREVER_CLASS_SLUGS];
}

export function talentsForeverAttribution(): string {
  return "Talent data from Talents Forever (https://talentsforever.com), licensed CC BY 4.0.";
}
