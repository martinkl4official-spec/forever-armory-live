import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HERO_ART_COMBINATIONS, HERO_ART_VARIANTS, resolveHeroArtwork } from "@/lib/hero-artwork";

const hunter = { race: "Night Elf", className: "Hunter", faction: "ALLIANCE" };

describe("Hero Art Library", () => {
  it("tracks 56 unique faction-specific combinations", () => {
    expect(new Set(HERO_ART_COMBINATIONS).size).toBe(56);
    expect(HERO_ART_COMBINATIONS.filter((key) => key.startsWith("alliance/"))).toHaveLength(28);
    expect(HERO_ART_COMBINATIONS.filter((key) => key.startsWith("horde/"))).toHaveLength(28);
    expect(HERO_ART_COMBINATIONS).toContain("alliance/skyborne/mage");
    expect(HERO_ART_COMBINATIONS).toContain("horde/skyborne/shaman");
    expect(HERO_ART_COMBINATIONS).not.toContain("horde/skyborne/mage");
  });

  it("selects dedicated silhouettes over the same Alliance background", () => {
    const art = resolveHeroArtwork({ ...hunter, race: " night-elf ", className: "HUNTER" });
    expect(art).toMatchObject({
      src: "/artwork/heroes/alliance/night-elf/hunter-male.webp",
      background: "/artwork/heroes/alliance-background.webp",
    });
    expect(resolveHeroArtwork({ ...hunter, race: "Dwarf", className: "Shaman" })).toMatchObject({
      src: "/artwork/heroes/alliance/dwarf/shaman-male.webp",
      background: art?.background,
    });
    expect(resolveHeroArtwork({ ...hunter, className: "Rogue" })?.background).toBe(art?.background);
  });

  it("publishes only variants in the supported race and class matrix", () => {
    expect(new Set(HERO_ART_VARIANTS).size).toBe(HERO_ART_VARIANTS.length);
    for (const variant of HERO_ART_VARIANTS) {
      const key = variant.replace(/-(male|female)$/, "");
      const [faction, race, className] = key.split("/");
      const gender = variant.slice(key.length + 1);
      expect(HERO_ART_COMBINATIONS).toContain(key);
      const art = resolveHeroArtwork({
        faction: faction ?? null,
        race: race ?? null,
        className: className ?? null,
        gender,
      });
      if (!art) throw new Error(`Cannot resolve ${variant}`);
      expect(art.background).toBe(`/artwork/heroes/${faction}-background.webp`);
      expect(existsSync(`public${art.src}`)).toBe(true);
      expect(existsSync(`public${art.avatar}`)).toBe(true);
    }
  });

  it("uses a separate shared design for Horde archetypes", () => {
    expect(
      resolveHeroArtwork({ race: "Orc", className: "Warrior", faction: "HORDE" }),
    ).toMatchObject({
      src: "/artwork/heroes/horde/orc/warrior-male.webp",
      background: "/artwork/heroes/horde-background.webp",
    });
  });
  it("keeps the campsite for coverage gaps, explicit missing variants or mismatched metadata", () => {
    expect(resolveHeroArtwork({ ...hunter, className: "Mage" })).toBeNull();
    expect(resolveHeroArtwork({ ...hunter, faction: "HORDE" })).toBeNull();
    expect(resolveHeroArtwork({ ...hunter, race: "Skyborne", faction: null })).toBeNull();
  });
});
