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

## December 10, 2026 · Rebirth polish

- Continued from the deployed checkpoint `57d4a33`. The current pass is local.
- Rebuilt Welcome, account entry and character lookup around shared public navigation and the existing citadel and archive illustrations. Removed the Eclipse release popup and duplicated character actions.
- Reworked Social around Friends and Invitations, with an expandable add-friend form. Aligned onboarding, settings navigation and account controls with the shared shell.
- Moved character identity and stats ahead of the portrait in the shared armory. Added a mobile jump to equipment and constrained equipment rows for 320px layouts.
- Updated the install cache to the text-free Rebirth helm and cleared session query data on sign-in and sign-out.
- Live Blizzard lookup and isolated signed-in fixtures were used for separate browser checks. The local ForeverDB key is empty. See [the release report](REBIRTH_RELEASE_REPORT.md) for results and screenshots.

## December 10, 2026 · Interface simplification

- Rebuilt Home around the primary character and an actionable Continue list. Removed its duplicate item search, equipment snapshots, advice panel, floating menu and install prompt. Their working tools are available through Intelligence, Heroes and Settings.
- Added a desktop sidebar while retaining the mobile dock. Flattened armory tabs, equipment rows and Social lists. Reduced the public Welcome screen to the product, account creation and character lookup.
- Replaced separate Intelligence category and tool navigation with a single grouped selector. Existing tool URLs still resolve individually. Friends and Invitations now have linkable views.
- Removed seven retired UI components and their obsolete Home and navigation styling. Existing stored preferences still control compact Home and optional shortcuts.

Browser captures using isolated signed-in data include [Home desktop](docs/rebirth/tidy-home-1440.jpg), [Heroes mobile](docs/rebirth/tidy-heroes-390.jpg) and [Intelligence desktop](docs/rebirth/tidy-intelligence-1440.jpg).

## December 10, 2026 · In-game companion

- Added a native Lua add-on targeting Forever interface 16001. Its Armory panel shows the equipped character with native tooltips and target inspect. Friends uses the game’s character friends list and supports filtering, whispering and player-triggered party invitations.
- Packaged the text-free Rebirth helm with the add-on. Settings includes an install guide and a downloadable ZIP. The copyable profile link connects to the existing public EU lookup.
- Lua 5.1 smoke test and ZIP integrity checks passed. The smoke test simulates client APIs. In-client layout, inspection and invitations remain unverified. Website accounts and saved plans remain on the web.

See [installation and feature details](addon/README.md).

## December 10, 2026 · Interactive web armory

- Moved the 19 equipment slots around the official Blizzard portrait, with armor and accessories on either side and weapons below. Added mouse and keyboard previews, item inspection sheets, portrait enlargement, a readable equipment list, and direct roster cycling. Refined the desktop profile header after checking that the weapon row fits in a 900px viewport.
- Removed an empty local configuration override that suppressed the existing ForeverDB key. Verified the authenticated provider through the app’s production server functions.
- Added catalog pagination, exact item-ID lookup, quality and level filters, and details for hidden records and quest rewards. Updated dungeons to use the documented full loot response. Updated spellbook ranks, item sets, and change filters to match live payloads.
- Aligned gear comparison with the provider’s slot identifiers and item IDs. Exposed specialization, PvE/PvP, level and acquisition filters in Best in Slot. Added a live provider check in Settings.
- Reused the current character and faction art. Captured the same public Blizzard character and a signed-in layout fixture across desktop and phone sizes.

See [the interactive armory release notes](REBIRTH_RELEASE_REPORT.md#interactive-armory-and-foreverdb).
