# Forever Armory Hero Art Library

## Scope and rollout

Home gets a reusable collection of original, pre-rendered archetype illustrations. The first collection establishes the visual standard with Night Elf Hunter, Dwarf Shaman and Night Elf Rogue. Armory continues to display official portraits and equipped gear. This project adds static WebP assets and client-side selection.

1. Establish a shared composition with a full figure in the central crop, low-detail edges, grounded materials and the amber rim light of the supplied Night Elf Hunter reference. Separate the full-body cutouts from the scenery. All Alliance archetypes share one ruined alpine valley plate. All Horde archetypes share a separate red canyon plate in the same painterly style. Class cues come from equipment, pose and small effects on the cutouts.
2. Integrate the three pilot subjects and check artwork loading, roster switching, fallback, small-screen crops and reduced motion.
3. Produce the second body variant for each pilot subject, then extend the Alliance and Horde sets using the same art direction. Add each file to the shipped manifest only after reviewing its crop and encoded size.
4. Review the complete coverage matrix, profile Home asset requests and run final responsive regressions before release.

The working matrix has 56 faction-specific race/class combinations, 28 per faction. Two body variants per combination give 112 assets. The two Skyborne branches have distinct faction keys. Blizzard confirms their shared Druid, Hunter, Rogue and Warrior classes, with Mage for High Order and Shaman for Windshaper. [Blizzard race and class overview](https://worldofwarcraft.blizzard.com/en-us/news/24304075/) · [Blizzard Skyborne overview](https://worldofwarcraft.blizzard.com/en-us/news/24302071)

## Data and fallback

Use existing saved race, class and faction for the lookup. The live character payload can contain gender, but the saved roster does not persist it. The resolver accepts an explicit body variant when metadata is available and otherwise picks the catalog's designated illustration for that combination. Pilot defaults depict masculine archetypes. The illustration is visibly identified as archetype art, so the chosen art is never presented as a verified likeness. Unknown race/class, faction conflicts, missing assets and failed downloads use a single official portrait or its existing placeholder. If the faction plate loaded, it can remain visible behind the official portrait. Skyborne need a faction or an unambiguous branch label.

## Runtime and assets

The showcase requests only the selected hero's full-size cutout and the shared faction plate. The browser reuses the same faction plate for other heroes of that faction. Keep artwork paths static, use WebP, and progressively show the art when decoded. Use a single framing for phone and desktop and preserve enough surrounding space to keep the figure visible. Respect reduced motion. Home displays only the selected hero. The full roster stays beside the showcase on desktop and below it on phones. Its small art-derived WebP avatars load lazily and use official avatars as a fallback. The selected hero link and Add hero remain available while art loads.

Files are organized under public/artwork/heroes by faction, race, class and variant. The catalog lives in src/lib/hero-artwork.ts. Batch reviews should check readable silhouettes, correct race and class cues, feet and weapons within crop, consistent color grading, no text, and WebP size. The pilot target is at most 300 KiB per image.

## Pilot delivery

The supplied Night Elf Hunter is the visual reference for color, materials, lens and lighting. All three Alliance archetypes use the same alpine-ruins background file. The Horde pilot uses the separate canyon background. The independent character layers and background files each fit within 300 KiB. Roster thumbnail files are each under 18 KiB.

| Archetype        | Faction  | Phone                                           | Desktop                                           |
| ---------------- | -------- | ----------------------------------------------- | ------------------------------------------------- |
| Night Elf Hunter | Alliance | [390 px](docs/hero-art-library/hunter-390.jpg)  | [1440 px](docs/hero-art-library/hunter-1440.jpg)  |
| Dwarf Shaman     | Alliance | [390 px](docs/hero-art-library/shaman-390.jpg)  | [1440 px](docs/hero-art-library/shaman-1440.jpg)  |
| Night Elf Rogue  | Alliance | [390 px](docs/hero-art-library/rogue-390.jpg)   | [1440 px](docs/hero-art-library/rogue-1440.jpg)   |
| Orc Warrior      | Horde    | [390 px](docs/hero-art-library/warrior-390.jpg) | [1440 px](docs/hero-art-library/warrior-1440.jpg) |

Preview accounts and equipment use isolated test data. The four archetypes and two faction files are ready locally. The remaining 108 body-specific illustrations are the next production phase. Fully automatic selection between both variants still needs a reliable roster body-type field once both illustrations exist.

TypeScript, 206 unit tests and a local production build passed. Browser checks exercised shared background reuse, Horde switching, selected-hero Armory links, narrow layout, reduced motion and unavailable-art fallback. No production system was changed.

## Collection expansion

The library now contains 112 of 112 full-size illustrations and 112 matching roster avatars. Alliance and Horde coverage is complete. No variants remain pending.

### Coverage tracker

Completed variants stay listed below so a later session can resume from the actual files. After each batch, run `node scripts/hero-art-manifest.mjs` and refresh these lists from the generated manifest.

**Completed (112 / 112)**

- alliance/dwarf/hunter-female
- alliance/dwarf/hunter-male
- alliance/dwarf/paladin-female
- alliance/dwarf/paladin-male
- alliance/dwarf/priest-female
- alliance/dwarf/priest-male
- alliance/dwarf/rogue-female
- alliance/dwarf/rogue-male
- alliance/dwarf/shaman-female
- alliance/dwarf/shaman-male
- alliance/dwarf/warrior-female
- alliance/dwarf/warrior-male
- alliance/gnome/mage-female
- alliance/gnome/mage-male
- alliance/gnome/priest-female
- alliance/gnome/priest-male
- alliance/gnome/rogue-female
- alliance/gnome/rogue-male
- alliance/gnome/warlock-female
- alliance/gnome/warlock-male
- alliance/gnome/warrior-female
- alliance/gnome/warrior-male
- alliance/human/hunter-female
- alliance/human/hunter-male
- alliance/human/mage-female
- alliance/human/mage-male
- alliance/human/paladin-female
- alliance/human/paladin-male
- alliance/human/priest-female
- alliance/human/priest-male
- alliance/human/rogue-female
- alliance/human/rogue-male
- alliance/human/warlock-female
- alliance/human/warlock-male
- alliance/human/warrior-female
- alliance/human/warrior-male
- alliance/night-elf/druid-female
- alliance/night-elf/druid-male
- alliance/night-elf/hunter-female
- alliance/night-elf/hunter-male
- alliance/night-elf/priest-female
- alliance/night-elf/priest-male
- alliance/night-elf/rogue-female
- alliance/night-elf/rogue-male
- alliance/night-elf/warrior-female
- alliance/night-elf/warrior-male
- alliance/skyborne/druid-female
- alliance/skyborne/druid-male
- alliance/skyborne/hunter-female
- alliance/skyborne/hunter-male
- alliance/skyborne/mage-female
- alliance/skyborne/mage-male
- alliance/skyborne/rogue-female
- alliance/skyborne/rogue-male
- alliance/skyborne/warrior-female
- alliance/skyborne/warrior-male
- horde/orc/hunter-female
- horde/orc/hunter-male
- horde/orc/mage-female
- horde/orc/mage-male
- horde/orc/rogue-female
- horde/orc/rogue-male
- horde/orc/shaman-female
- horde/orc/shaman-male
- horde/orc/warlock-female
- horde/orc/warlock-male
- horde/orc/warrior-female
- horde/orc/warrior-male
- horde/skyborne/druid-female
- horde/skyborne/druid-male
- horde/skyborne/hunter-female
- horde/skyborne/hunter-male
- horde/skyborne/rogue-female
- horde/skyborne/rogue-male
- horde/skyborne/shaman-female
- horde/skyborne/shaman-male
- horde/skyborne/warrior-female
- horde/skyborne/warrior-male
- horde/tauren/druid-female
- horde/tauren/druid-male
- horde/tauren/hunter-female
- horde/tauren/hunter-male
- horde/tauren/shaman-female
- horde/tauren/shaman-male
- horde/tauren/warrior-female
- horde/tauren/warrior-male
- horde/troll/hunter-female
- horde/troll/hunter-male
- horde/troll/mage-female
- horde/troll/mage-male
- horde/troll/priest-female
- horde/troll/priest-male
- horde/troll/rogue-female
- horde/troll/rogue-male
- horde/troll/shaman-female
- horde/troll/shaman-male
- horde/troll/warlock-female
- horde/troll/warlock-male
- horde/troll/warrior-female
- horde/troll/warrior-male
- horde/undead/mage-female
- horde/undead/mage-male
- horde/undead/paladin-female
- horde/undead/paladin-male
- horde/undead/priest-female
- horde/undead/priest-male
- horde/undead/rogue-female
- horde/undead/rogue-male
- horde/undead/warlock-female
- horde/undead/warlock-male
- horde/undead/warrior-female
- horde/undead/warrior-male

**Pending (0 / 112)**

None.

Each illustration uses the same fixed WebP background as every other hero in its faction. The generated registry indexes only pairs of full-size art and matching avatars. Run `node scripts/hero-art-manifest.mjs` after adding a pair. It enforces file naming, the two shared backgrounds, and size budgets of 300 KiB per character illustration and 24 KiB per roster avatar. The resolver test also checks the supported class matrix and the exact faction background URL for each variant.

| Latest screen preview  | Phone                                                  | Desktop                                                  |
| ---------------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| Alliance Human Paladin | [390 px](docs/hero-art-library/paladin-female-390.jpg) | [1440 px](docs/hero-art-library/paladin-female-1440.jpg) |
| Horde Undead Warlock   | [390 px](docs/hero-art-library/warlock-male-390.jpg)   | [1440 px](docs/hero-art-library/warlock-male-1440.jpg)   |

Skyborne subjects use Blizzard’s published skin and ear styling as visual context and distinguish High Order magic from Windshaper elemental visuals. [Blizzard Skyborne overview](https://worldofwarcraft.blizzard.com/en-us/news/24302071)

## Home reference refinement

The desktop header, hero frame, stat and action rows, roster, and Next Steps panel were aligned against the supplied 1672 × 941 reference. The account control uses the primary roster portrait when available. Home keeps its selected state, the two shared faction plates, and the original Forever Armory emblem. The phone layout stacks the same actions above a full-width roster.

The Home tiles display saved item level, level, faction, and realm. The reference's Health, Ranged AP, and Crit values are absent from this data model. The Dungeon Finder card opens dungeons for the selected hero without claiming a particular dungeon recommendation.

[Desktop Home](docs/hero-art-library/home-redesign-1672.jpg) · [Phone Home](docs/hero-art-library/home-redesign-390.jpg) · [Phone roster](docs/hero-art-library/home-redesign-390-roster.jpg)

Two original square thumbnails were generated using built-in ImageGen and encoded as local WebPs. The prompts called for realistic painterly materials, strong centered silhouettes, cool edges, warm gold light, and no text, logo, or interface.

- [Gear thumbnail](public/art/home-gear.webp) · A forged dark steel fantasy knight helmet with narrow eye-slits and ornate etched gold edging on a smoky obsidian backdrop.
- [Dungeon thumbnail](public/art/home-dungeon.webp) · A pointed stone arch in a deep slate-blue cavern, with stone steps leading inward to amber firelight.
