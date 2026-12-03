# Forever Armory — Ascension

Branch: `ascension/ultimate-transformation`  
Checkpoint: `checkpoint/remastered-before-ascension` (commit `4726fb9` Forever Armory: Remastered)

## Intent

Elevate the Remastered foundation into a coherent cinematic product without rewriting working Blizzard/Supabase flows. Official character renders and equipment icons remain authoritative. Live authenticated app remains the design reference.

## Systems introduced

### Design tokens & materials
- Motion: `--ease-spring`, `--ease-soft`, `--motion-stage`, `--motion-route`, `--motion-enter`, `--motion-fast`
- Surfaces: `panel-ascended` glass material with edge light and inset highlights
- Class lighting: `[data-class="…"]` → `--class-light` for portrait stage, home hero card, identity strip
- Shared `pressable` micro-interaction on interactive controls

### Visual quality budget
- [`src/lib/ascension.ts`](src/lib/ascension.ts) — high / medium / low with reduced-motion and save-data heuristics
- [`src/hooks/use-visual-quality.ts`](src/hooks/use-visual-quality.ts) — live quality + document visibility
- Particles only on **high**; atmosphere animation pauses when the document is hidden or the layer is offscreen

### Living atmosphere
- [`Atmosphere`](src/components/wow/Atmosphere.tsx) — fog, soft bloom, mood-aware embers (alliance / horde / journey)
- Wired into [`FactionBackdrop`](src/components/wow/FactionBackdrop.tsx) and [`JourneyBackdrop`](src/components/journey/JourneyBackdrop.tsx)
- Embers suppressed on narrow viewports and under reduced motion

### Character & equipment
- Portrait reveal + class rim wash + contact shadows ([`CharacterPortrait`](src/components/wow/CharacterPortrait.tsx))
- Class-lit identity strip and ascended paperdoll chrome ([`CharacterArmory`](src/components/wow/CharacterArmory.tsx))
- Rarity-coloured slot selection (`slot-ascended` + `--quality-ring`) instead of flat gold borders
- Mobile item details remain a bottom sheet with spring entrance

### Product surfaces
- Home primary hero card + social pulse + tips use ascended materials
- Auth panel, Welcome tip, Social add-friend form, Lookup hero, Heroes empty states, onboarding empties, root errors, dialogs share the same material language
- App tab indicator uses spring motion and restrained gold glow

## Preserved

- Official Blizzard `renderUrl` / item icons and proportions
- Slot order and paperdoll layout
- Auth, heroes, social server functions and RLS
- Remaster artwork WebP derivatives
- Journey gates and Player ID flows
- Reduced-motion hard kill for decorative effects

## Verification

- `npx tsc --noEmit`
- `npx vitest run` (includes `src/test/ascension.test.ts`)
- `npx vite build`

Owner validates on phone via deploy console against https://forever-armory-live-auiw.vercel.app

## Rollback

```bash
git checkout checkpoint/remastered-before-ascension
# or selectively:
git restore --source=checkpoint/remastered-before-ascension -- src
```
