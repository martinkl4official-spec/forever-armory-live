# Forever Armory 6.0 · Rebirth

## December 9, 2026

- Began with a clean checkout at `c013f9d` on `eclipse/full-redesign`. Created `codex/rebirth` from that commit. The previous branch is the baseline checkpoint.
- Reviewed the routes, source, migrations, tests and Ascension, Intelligence and Eclipse reports. Built the original commit separately for equivalent browser captures. The audit found duplicated equipment summaries, a permanently empty-gear assumption on Home, an unsolicited release dialog on every entry surface, a lookup button leading to a second lookup button and multiple paths to the same Intelligence tools.
- Assigned the four primary destinations to Home, Heroes, Intelligence and Social. Settings and account controls live in the account menu. Public character lookup remains accessible without an account. Heroes owns the character context. Intelligence owns the game-reference tools.
- Generated an angular gold helm for the installed app, an alpine citadel for the public entry and Home, and a compass still life for Intelligence. Kept character renders and game icons on their existing provider paths.
- Implementing screen layouts, navigation and shared styling. Browser review, integration checks and the release report follow.

## Continuation (Composer) — same day

Codex stopped mid-implementation. Preserved all Rebirth markup and assets, then completed the unfinished layer:

### Completed from Codex (preserved)
- Home rewrite (`personal-*` layout, pursuits, journal, banner art)
- Heroes structure (roster sheet, Armory / Optimize / Journey views, optimize tool list)
- Intelligence archive IA (Discover / Optimize / Plan groups, masthead art)
- Settings rewrite (appearance / app / sources)
- AppShell + JourneyTopBar + AppTabs rebirth chrome (`rb-*`)
- CharacterArmory + EquipmentSlot rewrite
- Items route consolidated into Intelligence redirect
- Artwork: `/art/armory-pass.webp`, `/art/archive.webp`, rebirth icons, Hedvig + DM Sans fonts

### Incomplete when Codex stopped (finished here)
- `src/styles/heroes-rebirth.css` was **missing** while imported — created full Heroes/Armory visual system
- `src/styles/personal-rebirth.css` was **empty** — filled Home/Settings/FAB styles
- `src/styles/rebirth-shell.css` was **missing** — created shell, top bar, mobile bottom dock
- TypeScript breaks: Lucide `Map` shadowing `new Map()`, AppShell `alerts` prop, lookup `ArmoryTools.source`
- Heroes not wired through AppShell — now uses shared shell + scroll
- Fonts still pointing at Cinzel/Manrope Google CSS — switched to local Hedvig + DM Sans
- Manifest/favicon still Eclipse assets — pointed at rebirth icons

### Verification
- `npx tsc --noEmit` — clean
- `npx vitest run` — 176 passed
- `npx vite build` — clean; rebirth CSS tokens present in production bundle
- Preview smoke: fonts resolve to Hedvig Letters Serif / DM Sans; art and icons served from `.output/public`

### Not done / intentional deferrals
- Automatic production deploy (explicitly out of scope for this continuation)
- Public `/lookup` chrome still uses legacy eclipse shell wrappers (armory body uses rebirth armory CSS when CharacterArmory mounts)
- Social surface still largely Eclipse copy — functional, not fully restyled to personal-rebirth language
- No new artwork generated

Baseline remains protected at `c013f9d` (`eclipse/full-redesign`).
