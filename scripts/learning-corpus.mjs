import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Repeatable extract of Talents Forever client spellbooks into Learning Room files. */

export const LEARNING_CLASS_SLUGS = [
  "warrior",
  "paladin",
  "hunter",
  "rogue",
  "priest",
  "shaman",
  "mage",
  "warlock",
  "druid",
];

const CLASS_NAME = {
  warrior: "Warrior",
  paladin: "Paladin",
  hunter: "Hunter",
  rogue: "Rogue",
  priest: "Priest",
  shaman: "Shaman",
  mage: "Mage",
  warlock: "Warlock",
  druid: "Druid",
};

const CAST_TIME = /^(Instant|Channeled|Next melee|\d+(?:\.\d+)? sec cast)$/;

function blank(value) {
  const trimmed = String(value ?? "").trim();
  return trimmed ? trimmed : null;
}

function formatRow(row) {
  const left = row[0];
  const right = row[1];
  if (left && right) return `${left} · ${right}`;
  return left || right;
}

/** Map tooltip rows onto cost, range, cast, and cooldown only when the shape is unambiguous. */
export function parseSpellTooltip(lines) {
  const empty = { cost: null, range: null, castTime: null, cooldown: null, extra: null };
  if (!Array.isArray(lines) || lines.length === 0) return empty;
  const rows = lines.map((row) => [blank(row?.[0]), blank(row?.[1])]);
  const castIndex = rows.findIndex((row) => row[0] && CAST_TIME.test(row[0]));
  const extra = [];
  let cost = null;
  let range = null;
  let castTime = null;
  let cooldown = null;

  if (castIndex === 0 && rows.length === 1) {
    castTime = rows[0][0];
    cooldown = rows[0][1];
  } else if (castIndex === 1) {
    cost = rows[0][0];
    range = rows[0][1];
    castTime = rows[1][0];
    cooldown = rows[1][1];
    for (let index = 2; index < rows.length; index += 1) {
      const text = formatRow(rows[index]);
      if (text) extra.push(text);
    }
  } else if (castIndex > 1) {
    for (let index = 0; index < castIndex; index += 1) {
      const text = formatRow(rows[index]);
      if (text) extra.push(text);
    }
    castTime = rows[castIndex][0];
    cooldown = rows[castIndex][1];
    for (let index = castIndex + 1; index < rows.length; index += 1) {
      const text = formatRow(rows[index]);
      if (text) extra.push(text);
    }
  } else {
    for (const row of rows) {
      const text = formatRow(row);
      if (text) extra.push(text);
    }
  }

  return { cost, range, castTime, cooldown, extra: extra.length ? extra : null };
}

export function learningAbilityId(name) {
  const id = name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!id) throw new Error(`Cannot build a learning id for "${name}"`);
  return id;
}

function learnedLevel(spell) {
  const match = typeof spell.lv === "string" ? spell.lv.match(/^Learned at level (\d+)$/) : null;
  return match ? Number(match[1]) : null;
}

function learnTag(spell) {
  if (spell.ns === "quest") return "quest";
  if (spell.nt === 1) return "portal";
  if (spell.nt === 2) return "tome";
  if (spell.nt === 3) return "talent";
  if (spell.nt === 4) return "untrained";
  if (spell.nt == null && spell.ns == null) return null;
  return { unknown: spell.nt ?? spell.ns };
}

export function buildLearningClass(raw, classSlug) {
  const className = CLASS_NAME[classSlug];
  if (!className) throw new Error(`Unknown learning class ${classSlug}`);
  if (raw?.class !== className) {
    throw new Error(`Expected ${className} export, received ${raw?.class ?? "nothing"}`);
  }
  const book = raw.spellbook ?? {};
  const descriptions = raw.spell_desc ?? {};
  const talents = new Set(Array.isArray(book.talents) ? book.talents : []);
  const icons = book.icons ?? {};
  const gaps = [];
  const abilities = [];
  const byName = new Map();
  const spellIds = new Set();
  const ntTalentNames = new Set();
  let missingLevel = 0;
  let missingTooltip = 0;
  let unknownLearnFlags = 0;

  for (const tab of book.tabs ?? []) {
    for (const pair of tab.spells ?? []) {
      const name = String(pair?.[0] ?? "").trim();
      const rankLabel = String(pair?.[1] ?? "").trim();
      if (!name) continue;
      const key = `${className}|${name}|${rankLabel}`;
      const spell = descriptions[key];
      if (!spell || !Number.isInteger(spell.id) || spell.id <= 0) {
        gaps.push(`Omitted ${name}${rankLabel ? ` (${rankLabel})` : ""} because the export has no spell id.`);
        continue;
      }
      if (spellIds.has(spell.id)) {
        throw new Error(`Duplicate spell id ${spell.id} in ${className}`);
      }
      spellIds.add(spell.id);
      const tag = learnTag(spell);
      if (tag && typeof tag === "object") {
        unknownLearnFlags += 1;
        gaps.push(`Unrecognized learn flag on ${name}${rankLabel ? ` (${rankLabel})` : ""}.`);
      }
      const learn = tag && typeof tag === "object" ? null : tag;
      if (learn === "talent") ntTalentNames.add(name);
      const tooltip = parseSpellTooltip(spell.l);
      if (!Array.isArray(spell.l) || spell.l.length === 0) missingTooltip += 1;
      const level = learnedLevel(spell);
      if (level == null) missingLevel += 1;
      const rank = {
        rank: rankLabel || null,
        level,
        spellId: spell.id,
        description: blank(spell.d),
        school: blank(spell.sc),
        cost: tooltip.cost,
        range: tooltip.range,
        castTime: tooltip.castTime,
        cooldown: tooltip.cooldown,
        spellPower: blank(spell.co),
        icon: blank(icons[name]),
        learnTag: learn,
        extra: tooltip.extra,
        sourceNote: blank(spell.src),
      };
      let ability = byName.get(name);
      if (!ability) {
        ability = {
          id: learningAbilityId(name),
          name,
          line: blank(tab.name),
          talentGranted: false,
          ranks: [],
        };
        byName.set(name, ability);
        abilities.push(ability);
      }
      ability.ranks.push(rank);
    }
  }

  const ids = new Set();
  for (const ability of abilities) {
    if (ids.has(ability.id)) throw new Error(`Duplicate ability id ${ability.id} in ${className}`);
    ids.add(ability.id);
    const listed = talents.has(ability.name);
    const flagged = ability.ranks.some((rank) => rank.learnTag === "talent");
    ability.talentGranted = listed || flagged;
    if (listed !== flagged) {
      gaps.push(
        `${ability.name} is ${listed ? "on the export talent list" : "flagged nt=3"} but ${listed ? "its ranks are not flagged nt=3" : "it is not on the export talent list"}.`,
      );
    }
  }

  for (const name of talents) {
    if (!byName.has(name)) gaps.push(`${name} is on the export talent list but has no class spellbook row.`);
  }

  const generalRows = Array.isArray(book.general) ? book.general.length : 0;
  if (generalRows) {
    gaps.push(`General tab (${generalRows} rows) is not included. It is shared weapon and proficiency training, not this class spellbook.`);
  }
  const gone = Array.isArray(book.gone) ? book.gone.filter((name) => typeof name === "string" && name.trim()) : [];
  if (gone.length) gaps.push(`Listed as removed in this export and not included: ${gone.join(", ")}.`);
  if (missingLevel) {
    gaps.push(
      `${missingLevel} ${missingLevel === 1 ? "rank has" : "ranks have"} no learned level in the export.`,
    );
  }
  if (missingTooltip) {
    gaps.push(
      `${missingTooltip} ${missingTooltip === 1 ? "rank has" : "ranks have"} no tooltip lines, so cost, range, cast, and cooldown stay unavailable.`,
    );
  }
  if (!blank(raw.generated)) gaps.push("The export has no checked date.");
  if (!blank(book.build)) gaps.push("The export has no game build.");
  if (unknownLearnFlags) gaps.push(`${unknownLearnFlags} ranks have a learn flag this importer does not recognize.`);

  return {
    classSlug,
    className,
    checked: blank(raw.generated) ?? "unavailable",
    gameBuild: blank(book.build) ?? "unavailable",
    sourceUrl: `https://talentsforever.com/export/${classSlug}.json`,
    license: "CC BY 4.0",
    attribution:
      "Spell data from Talents Forever (https://talentsforever.com), licensed CC BY 4.0. Game text belongs to Blizzard Entertainment.",
    coverageNote:
      "Includes every class-tab rank that has a spell id. Descriptions are the export's Forever tooltip. Classic comparison text is not copied. The general tab is omitted.",
    coverageGaps: gaps,
    abilities,
  };
}

function dataRoot() {
  return join(dirname(fileURLToPath(import.meta.url)), "..", "src", "data");
}

export function readTalentsForeverClass(classSlug) {
  return JSON.parse(readFileSync(join(dataRoot(), "talents-forever", `${classSlug}.json`), "utf8"));
}

export function writeLearningCorpus() {
  const root = join(dataRoot(), "learning");
  const counts = [];
  for (const classSlug of LEARNING_CLASS_SLUGS) {
    const built = buildLearningClass(readTalentsForeverClass(classSlug), classSlug);
    const ranks = built.abilities.reduce((sum, ability) => sum + ability.ranks.length, 0);
    const talents = built.abilities.filter((ability) => ability.talentGranted).length;
    counts.push({ classSlug, abilities: built.abilities.length, ranks, talents });
    writeFileSync(join(root, `${classSlug}.json`), `${JSON.stringify(built, null, 2)}\n`);
  }
  return counts;
}

if (process.argv[1]?.endsWith("learning-corpus.mjs")) {
  const counts = writeLearningCorpus();
  for (const row of counts) {
    console.log(`${row.classSlug}\tabilities ${row.abilities}\tranks ${row.ranks}\ttalent abilities ${row.talents}`);
  }
}
