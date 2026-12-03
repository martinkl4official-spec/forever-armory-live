# Forever Armory Remastered

## Production baseline

The owner verified Vercel deployment `55mqAoP9h` as Ready, Latest, Production and Current for `forever-armory-live-auiw`, from branch `main` via CLI update. Local Vercel project metadata matches that project name. The deployment script supports both pushing to `live/main` and running `npx vercel --prod --yes`. The dashboard supplies no source SHA for this deployment. The local comparison revision is `fb5f620d75c141f180c14bdbf356409840b301b7`.

The primary comparison is the owner's authenticated saved hero, Haal Jotunhain. Production and localhost each used a normal signed-in browser session. The local server used the existing Supabase and Blizzard configuration. Both sessions loaded the official portrait and 16 equipment icons in the 19-slot armory.

## Initial review

The production layout uses two compact columns of equipment icons flanking the full-width faction scene, three weapon slots below, and a single inspection row. Desktop and mobile both keep the active navigation tab gold. Reviewing the first local pass against production led to removing the wide equipment labels, trimming the header and roster padding, and restoring full-width navigation. Welcome, account, home and social content use centered layouts.

## What changed

- The stage retains the existing landscape and faction artwork, character scale, official render source, and slot ordering. A class-tinted light separates the portrait from its background. Ground illumination fades in once. Desktop pointer lighting is limited to fine pointers with motion enabled.
- Equipment retains its rarity colors and familiar arrangement. Selection has a distinct border. A Details control exposes all stats in a keyboard-accessible desktop dialog or mobile sheet. Dismissal releases the dialog immediately.
- Shared controls use clearer focus and press feedback. Navigation retains its three destinations and animated gold selection. Reduced-motion preferences cover CSS effects and the fallback model's idle rotation.
- The emblem and faction scenes use smaller WebP derivatives. The original source artwork is retained. The official portrait and equipment URLs still come from the server.

## Authenticated comparison

| Viewport | Production | Remastered localhost |
|---|---|---|
| 390 × 844 | [Production mobile](docs/visual-upgrade/production-hero-390.jpg) | [Remastered mobile](docs/visual-upgrade/remastered-hero-390.jpg) |
| 1440 × 900 | [Production desktop](docs/visual-upgrade/production-hero-1440.jpg) | [Remastered desktop](docs/visual-upgrade/remastered-hero-1440.jpg) |

Chrome DevTools checked local widths of 320, 375, 390, 430, 768, 1024, 1440 and 1920 pixels. Every width retained the requested saved hero, loaded the official portrait and all 16 equipped icons, and reported document width equal to viewport width. The remaining three slots were empty. Visual inspection used the 390px and 1440px captures.

## Existing regression evidence

The earlier browser run used sample data and offline networking. Its `before-*` and `after-*` captures under `docs/visual-upgrade/` document the earlier fallback and signed-out checks. The production comparison above uses separate authenticated captures.

## Verification status

All 33 existing tests passed and TypeScript passed. Signed-in browser checks covered opening and leaving roster edit mode, selecting an equipped slot, opening and dismissing Details, and navigating through Social, Home and Heroes. The normal local production build passed with Windows filesystem access for Nitro dependency tracing. Lint on project sources reports one pre-existing Prettier error in `src/lib/journey.functions.ts` and six existing React Fast Refresh warnings.

WebKit and physical-device input were unavailable. Hero deletion, new registration and social writes were excluded from the live-account test. No production deployment was performed.

## Performance and dependencies

The four bundled artwork files dropped from 6,431,167 to 510,636 bytes (92% smaller). The landscape was already WebP. The installed dialog primitive handles focus and dismissal without a new dependency. Across all emitted client chunks, JavaScript grew from about 1.64 MB to 1.68 MB and CSS from about 104 kB to 109 kB. These are build sizes across routes. Device frame times and field loading metrics were not measured.

## Files and rollback

The application diff covers `src/styles.css`, `src/routes/{__root,welcome,auth,lookup}.tsx`, the three `src/routes/app/` screens, `src/routes/onboarding/hero.tsx`, the journey components (AppTabs, AuthPanel, HeroSelectionCard, JourneyBackdrop, JourneyEmblem, JourneyTopBar, PlayerBadge and SignOutButton), the shared button and dialog, and the six WoW components (CharacterArmory, CharacterPortrait, CharacterViewer, FactionBackdrop, ItemCard and SearchBar). Three WebP derivatives, this report and the comparison captures accompany the changes.

The upgrade is uncommitted in the original checkout. For rollback, review the file list against `fb5f620` with `git diff fb5f620 -- src`. Use `git restore -p --source=fb5f620 -- src` to select upgrade hunks individually and preserve any later work. Remove only the new WebP derivatives once their imports have been removed. Screenshots and this report are independent of the runtime. No database or deployment rollback is required.
