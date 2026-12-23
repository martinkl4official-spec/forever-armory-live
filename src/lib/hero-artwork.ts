import artworkFiles from "./hero-art-manifest.json";

const classesByRace = {
  alliance: {
    human: ["hunter", "mage", "paladin", "priest", "rogue", "warlock", "warrior"],
    dwarf: ["hunter", "paladin", "priest", "rogue", "shaman", "warrior"],
    "night-elf": ["druid", "hunter", "priest", "rogue", "warrior"],
    gnome: ["mage", "priest", "rogue", "warlock", "warrior"],
    skyborne: ["druid", "hunter", "mage", "rogue", "warrior"],
  },
  horde: {
    orc: ["hunter", "mage", "rogue", "shaman", "warlock", "warrior"],
    undead: ["mage", "paladin", "priest", "rogue", "warlock", "warrior"],
    tauren: ["druid", "hunter", "shaman", "warrior"],
    troll: ["hunter", "mage", "priest", "rogue", "shaman", "warlock", "warrior"],
    skyborne: ["druid", "hunter", "rogue", "shaman", "warrior"],
  },
} as const;

export const HERO_ART_COMBINATIONS = Object.entries(classesByRace).flatMap(([faction, races]) =>
  Object.entries(races).flatMap(([race, classes]) =>
    classes.map((className: string) => `${faction}/${race}/${className}`),
  ),
);

const combinations = new Set(HERO_ART_COMBINATIONS);
export const HERO_ART_VARIANTS = artworkFiles;
const library = new Set(HERO_ART_VARIANTS);
const classAccents: Record<string, string> = {
  druid: "#8bb584",
  hunter: "#88bfa1",
  mage: "#9bb9e7",
  paladin: "#e5bd7c",
  priest: "#d8c6a5",
  rogue: "#baa7d8",
  shaman: "#89c3d6",
  warlock: "#b5a1dd",
  warrior: "#d3a279",
};

const branches = new Map([
  ["high-order", "alliance"],
  ["high-order-skyborne", "alliance"],
  ["skyborne-high-order", "alliance"],
  ["windshaper", "horde"],
  ["windshaper-skyborne", "horde"],
  ["skyborne-windshaper", "horde"],
]);

function slug(value: string | null | undefined) {
  return (
    value
      ?.trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") ?? ""
  );
}

export function resolveHeroArtwork(hero: {
  race: string | null;
  className: string | null;
  faction: string | null;
  gender?: string | null;
}) {
  const raceLabel = slug(hero.race);
  const branch = branches.get(raceLabel);
  const race = branch ? "skyborne" : raceLabel === "forsaken" ? "undead" : raceLabel;
  const className = slug(hero.className);
  const declaredFaction = slug(hero.faction);
  if (branch && declaredFaction && declaredFaction !== "neutral" && declaredFaction !== branch) {
    return null;
  }

  const faction =
    branch ??
    (declaredFaction === "alliance" || declaredFaction === "horde"
      ? declaredFaction
      : race !== "skyborne" && !declaredFaction
        ? Object.entries(classesByRace).find(([, races]) => Object.hasOwn(races, race))?.[0]
        : undefined);
  const key = `${faction}/${race}/${className}`;
  if (!combinations.has(key)) return null;

  const gender = slug(hero.gender);
  const knownVariant = gender === "male" || gender === "female";
  const variant = knownVariant ? gender : library.has(`${key}-male`) ? "male" : "female";
  const asset = `${key}-${variant}`;
  if (!library.has(asset)) return null;

  return {
    src: `/artwork/heroes/${asset}.webp`,
    avatar: `/artwork/heroes/${asset}-avatar.webp`,
    background: `/artwork/heroes/${faction}-background.webp`,
    accent: classAccents[className],
  };
}
