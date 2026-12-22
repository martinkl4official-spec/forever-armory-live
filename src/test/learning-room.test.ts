import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { FOREVER_CLASS_SLUGS } from "@/lib/intelligence/types";
import { coveredLearningClasses, hasLearningCorpus, loadLearningClass } from "@/lib/learning/corpus";
import {
  filterLearningAbilities,
  findLearningTarget,
  learningPath,
  resolveLearningClass,
} from "@/lib/learning/room";
import type { LearningAbility, LearningRank } from "@/lib/learning/types";
// The importer is a plain script so it can be re-run with node. It is not part of the app bundle.
// @ts-expect-error untyped local script
import { LEARNING_CLASS_SLUGS, buildLearningClass, readTalentsForeverClass } from "../../scripts/learning-corpus.mjs";

const hunter = loadLearningClass("hunter");

describe("Learning Room corpus", () => {
  it("keeps the room off ForeverDB and off the full talent export at runtime", () => {
    for (const file of [
      "src/lib/learning/corpus.ts",
      "src/lib/learning/load-class.ts",
      "src/lib/learning/normalize.ts",
      "src/lib/learning/room.ts",
      "src/components/eclipse/LearningRoom.tsx",
      "src/routes/app/learning.tsx",
    ]) {
      const text = readFileSync(file, "utf8");
      expect(text).not.toMatch(/foreverdb\.functions|fdbGet|from ["'][^"']*foreverdb/i);
      expect(text).not.toContain("talents-forever");
    }
  });

  it("matches the Talents Forever import for every class file", () => {
    expect(LEARNING_CLASS_SLUGS).toEqual([...FOREVER_CLASS_SLUGS]);
    expect(coveredLearningClasses()).toEqual([...FOREVER_CLASS_SLUGS]);
    for (const classSlug of LEARNING_CLASS_SLUGS) {
      const built = buildLearningClass(readTalentsForeverClass(classSlug), classSlug);
      const checkedIn = JSON.parse(readFileSync(`src/data/learning/${classSlug}.json`, "utf8"));
      expect(checkedIn).toEqual(built);
      const loaded = loadLearningClass(classSlug);
      expect(loaded?.classSlug).toBe(classSlug);
      expect(loaded?.role).toEqual(expect.any(String));
      expect(loaded?.abilities).toHaveLength(built.abilities.length);
      expect(hasLearningCorpus(classSlug)).toBe(true);
    }
  });

  it("keeps verified Hunter ranks and separates talent spells and editorial notes", () => {
    const mend = hunter?.abilities.find((ability) => ability.id === "mend-pet");
    expect(mend?.ranks.map((rank) => `${rank.spellId}@${rank.level}`)).toEqual([
      "136@12",
      "3111@20",
      "3661@28",
      "3662@36",
      "13542@44",
      "13543@52",
      "13544@60",
    ]);
    expect(mend?.whenUseful).toMatch(/pet/i);
    expect(hunter?.abilities.some((ability) => ability.name === "Wyvern Sting" || ability.name === "Attack")).toBe(false);
    expect(hunter?.abilities.find((ability) => ability.id === "bestial-wrath")).toMatchObject({
      talentGranted: true,
      ranks: [expect.objectContaining({ learnTag: "talent", spellId: 19574 })],
    });
    const rogue = loadLearningClass("rogue");
    expect(rogue?.coverageGaps.some((gap) => gap.includes("Mutilate"))).toBe(true);
    expect(rogue?.abilities.find((ability) => ability.id === "mutilate")?.talentGranted).toBe(true);
    const polymorph = loadLearningClass("mage")?.abilities.find((ability) => ability.id === "polymorph");
    expect(polymorph?.ranks.find((rank) => rank.rank === "Turtle")?.learnTag).toBe("tome");
    expect(loadLearningClass("paladin")?.abilities.find((ability) => ability.id === "sense-undead")?.ranks[0]?.level).toBeNull();
  });
});

describe("Learning Room filters", () => {
  const abilities = hunter?.abilities ?? [];

  it("defaults to the hero class when that class is known", () => {
    expect(resolveLearningClass(undefined, "Hunter")).toBe("hunter");
    expect(resolveLearningClass(undefined, "Warrior")).toBe("warrior");
    expect(resolveLearningClass("mage", "Hunter")).toBe("mage");
    expect(resolveLearningClass(undefined, null)).toBe("hunter");
    expect(resolveLearningClass(undefined, "Death Knight")).toBe("hunter");
  });

  it("groups Mend Pet and filters ranks only when a level is known", () => {
    const atTwelve = filterLearningAbilities(abilities, {
      search: "",
      view: "mine",
      heroLevel: 12,
      spell: undefined,
    });
    const mend = atTwelve.find((item) => item.ability.id === "mend-pet");
    expect(mend?.ranks.map((rank) => rank.spellId)).toEqual([136]);
    expect(atTwelve.some((item) => item.ability.id === "beast-lore")).toBe(false);

    const all = filterLearningAbilities(abilities, {
      search: "mend",
      view: "all",
      heroLevel: null,
      spell: undefined,
    });
    expect(all.map((item) => item.ability.name)).toEqual(["Mend Pet"]);
    expect(all[0]?.ranks).toHaveLength(7);
  });

  it("keeps a direct link visible when that rank is above the hero level", () => {
    const items = filterLearningAbilities(abilities, {
      search: "",
      view: "mine",
      heroLevel: 12,
      spell: "13544",
    });
    const mend = items.find((item) => item.ability.id === "mend-pet");
    expect(mend?.linkNote).toBe("above-level");
    expect(mend?.ranks.map((rank) => rank.spellId)).toEqual([136, 13544]);
    expect(findLearningTarget(abilities, "mend-pet")?.ability.name).toBe("Mend Pet");
    expect(findLearningTarget(abilities, "13544")?.rank?.level).toBe(60);
    expect(learningPath({ hero: "haal", classSlug: "hunter", spell: "136" })).toBe(
      "/app/learning?hero=haal&class=hunter&spell=136",
    );
  });

  it("leaves a rank with no level out of At my level unless the link asks for it", () => {
    const unknown: LearningRank = {
      rank: "Rank 2",
      level: null,
      spellId: 999001,
      description: null,
      school: null,
      cost: null,
      range: null,
      castTime: null,
      cooldown: null,
      spellPower: null,
      icon: null,
      learnTag: null,
      extra: null,
      sourceNote: null,
    };
    const ability: LearningAbility = {
      id: "sample",
      name: "Sample",
      line: null,
      talentGranted: false,
      whenUseful: null,
      ranks: [
        { ...unknown, rank: "Rank 1", level: 4, spellId: 999000, description: "Known" },
        unknown,
      ],
    };
    const hidden = filterLearningAbilities([ability], {
      search: "",
      view: "mine",
      heroLevel: 10,
      spell: undefined,
    });
    expect(hidden[0]?.ranks.map((rank) => rank.spellId)).toEqual([999000]);

    const linked = filterLearningAbilities([ability], {
      search: "",
      view: "mine",
      heroLevel: 10,
      spell: "999001",
    });
    expect(linked[0]?.linkNote).toBe("level-unavailable");
    expect(linked[0]?.ranks.map((rank) => rank.spellId)).toEqual([999000, 999001]);

    const unfiltered = filterLearningAbilities([ability], {
      search: "",
      view: "all",
      heroLevel: null,
      spell: undefined,
    });
    expect(unfiltered[0]?.ranks).toHaveLength(2);
  });
});
