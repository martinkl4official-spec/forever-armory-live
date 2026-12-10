# Forever Armory 6.0 · Rebirth release report

The local polish pass builds on deployed commit `57d4a33` on `codex/rebirth`. The original redesign baseline is `c013f9d`.

## Route and feature inventory

| Entry point | Capabilities |
| --- | --- |
| `/`, `/welcome`, `/auth` | Journey routing, account creation, sign-in and direct public lookup |
| `/lookup`, `/onboarding/hero` | Forever EU first and last name search, public equipment inspection, recent searches, sample fallback and roster onboarding |
| `/app`, `/app/heroes` | Primary hero overview, pursuits, journal, roster switching and management, Blizzard portrait, equipment groups and inspection, sharing, optimization and personal journey |
| `/app/intelligence`, `/app/items` | Item explorer, class changes, spellbook, sets, dungeons, best in slot, gear gaps and comparison, talent calculator, builds, wishlist, progression and advisor. Legacy Items links redirect here |
| `/app/compare` | Saved hero comparisons and swapping |
| `/app/social`, `/app/settings` | Friend requests, invitations and shared hero summaries. Appearance, app behavior, shortcuts, installation and data attribution |

The original audit reviewed the route tree, the shared armory and Intelligence components, provider adapters and two Supabase migrations. Supabase owns profiles, heroes, friendships, invitations and saved Intelligence data. Device-local settings and journey preferences use their existing storage. Blizzard uses the Forever EU namespace and official character media. Intelligence uses ForeverDB, the bundled Talents Forever data and Wowhead links and icons.

## Changes

- Public screens share a compact header and warm obsidian, parchment and antique gold styling. The opening screen uses the generated citadel and provides guest search. Lookup uses the archive artwork and shares the same armory as signed-in Heroes.
- Character name, level, item level and last-seen date sit above the portrait. The equipment shortcut brings phone users straight to the item list. The item sheet and disclosure by armor, jewelry and weapons remain available.
- Social divides roster and incoming or outgoing requests into two views. The local Player ID stays visible. Friend rows include the primary character name. The placeholder Party Intelligence panel and duplicate character strip were removed.
- The mobile dock is pinned to the viewport. Settings categories wrap at phone widths. Search opens the correct Intelligence tool and refreshes recent lookup entries when reopened. Compare has an explicit retry state.
- The service worker refreshes the shell cache with the text-free gold helm. The install manifest and Apple touch link use the same artwork. Session transitions clear React Query state.
- The generated citadel and archive WebP files total 299,066 bytes. They are used as decorative art. Character media and item art use their existing sources.

## Browser evidence

| Screen | Original | Polished |
| --- | --- | --- |
| Welcome | [Phone](docs/rebirth/original-welcome-390.jpg) · [Desktop](docs/rebirth/original-welcome-1440.jpg) | [Phone](docs/rebirth/polished-welcome-390.jpg) · [Desktop](docs/rebirth/polished-welcome-1440.jpg) |
| Sign-in | [Phone](docs/rebirth/original-login-390.jpg) · [Desktop](docs/rebirth/original-login-1440.jpg) | [Phone](docs/rebirth/polished-login-390.jpg) · [Desktop](docs/rebirth/polished-login-1440.jpg) |
| Blizzard character | [Phone](docs/rebirth/original-character-390.jpg) · [Desktop](docs/rebirth/original-character-1440.jpg) | [Phone](docs/rebirth/polished-character-390.jpg) · [Desktop](docs/rebirth/polished-character-1440.jpg) |
| Signed-in layouts | | [Heroes](docs/rebirth/fixture-heroes-390.jpg) · [Home](docs/rebirth/fixture-home-390.jpg) · [Intelligence](docs/rebirth/fixture-intelligence-390.jpg) · [Social](docs/rebirth/fixture-social-390.jpg) · [Settings](docs/rebirth/fixture-settings-390.jpg) · [Compare](docs/rebirth/fixture-compare-390.jpg) · [Onboarding](docs/rebirth/fixture-onboarding-390.jpg) |

Signed-in screenshots use isolated sample records. Some inherited `before-*` captures under `docs/rebirth/` show a dev-server failure. The original comparison captures above were taken from a separately built baseline.

## Verification

- TypeScript, all 177 Vitest tests, lint on changed TypeScript files and the production build passed. Full-source lint still reports existing formatting violations in untouched files.
- Chromium and WebKit covered 320, 375, 390, 430, 768 and 1440px. The public routes and populated Blizzard armory passed width checks. The seven isolated signed-in screens passed their layout checks, including the phone dock. Browser interaction checks covered form validation, talent allocation and refunds, wishlist navigation, roster switching, item inspection, the account menu and hero compare swapping.
- The production asset scan found zero occurrences of the configured credential values in public JavaScript, CSS or HTML. The service worker retains network-first navigation and bypasses server-function requests.

## Release limits and deployment

The Blizzard public lookup was exercised with live character data. The local ForeverDB key is empty, so authenticated catalog, item set, class, dungeon and BiS responses still need an environment with that key. Signed-in production writes and physical-device installation were outside this browser pass. The work includes zero schema changes.

Build using `npm run build` and review with `npm run preview`. Deploy through the existing Vercel project when authorized. To roll back a deployed polish release, promote the deployment for `57d4a33`. The local patch can be compared with `git diff 57d4a33`. No database rollback is required.

## Interactive armory and ForeverDB

The web pass adds a responsive equipment stage with the original character artwork, a separate equipment list and enlarged portrait, and focused item details. Item names and rarity follow the actual payload. The roster arrows keep the active Heroes tab when switching characters.

| Screen | Previous | Updated |
| --- | --- | --- |
| Live public character | [Phone](docs/rebirth/tidy-public-character-390.jpg) · [Desktop](docs/rebirth/tidy-public-character-1440.jpg) | [Phone](docs/rebirth/stage-lookup-390.jpg) · [Desktop](docs/rebirth/stage-lookup-1440.jpg) |
| Signed-in Heroes layout | [Phone](docs/rebirth/tidy-heroes-390.jpg) · [Desktop](docs/rebirth/tidy-heroes-1440.jpg) | [Phone](docs/rebirth/stage-heroes-390.jpg) · [Desktop](docs/rebirth/stage-heroes-1440.jpg) |
| Equipped item inspection | | [Desktop](docs/rebirth/stage-gear-details-1440.jpg) |

### ForeverDB server verification

The earlier empty-key finding was traced to an empty `FOREVERDB_API_KEY` entry in the ignored local override file. Removing the empty value restored the existing server configuration. The key stays server-side. The adapter limits destinations to the ForeverDB API origin, rejects redirects, coalesces identical requests, and uses the provider’s documented one-minute cache window. [ForeverDB endpoint reference](https://foreverdb.net/help/api-endpoints)

- Live item search returned 351 matches for “rune” during verification. The UI can request each page and filter by quality or required level. Records hidden by the game retain their provider availability note and omit unverified stats.
- Dungeon detail requests include `loot=full`. The interface preserves boss groups, other-creature drops and provider notes about provenance. It displays the provider’s level range when available.
- The spellbook displays nested ability ranks and requests spell details on demand. Set details read item IDs and set bonuses from the live response and resolve names in bounded pages through the shared item cache.
- Rankings use the provider’s specialization catalogue and slot IDs. Gear gap results distinguish the exact top item, a listed alternative, a different equipped item and an empty slot.

### Checks

- TypeScript, the production build and 182 tests passed. New coverage checks pagination, hidden items, full loot, request coalescing and slot IDs.
- The local production server passed authenticated checks for item search pages, visible and hidden item details, dungeon listings and full Deadmines loot, class abilities and spell details, set search and details, rankings and class changes. Public character lookup returned real Blizzard equipment and media.
- Chromium and WebKit layout checks covered 320, 375, 390, 430, 768, 1024, 1440 and 1920 pixels. Signed-in route checks used isolated accounts and live provider reads. The Social invite and cancellation test operated on isolated records.
- The complete catalog flow passed in Chromium and WebKit, covering item search and pagination, hidden records, full dungeon loot, spell ranks, item sets, rankings, gear gaps and class changes. Both browsers also passed equipment inspection, keyboard focus restoration, portrait zoom and roster navigation.
- A separate mobile-width Chromium pass confirmed that numeric item links open the correct details, wishlist entries persist, quality filters reach ForeverDB, equipment names appear in print and the comparison swap works.
- Compiled public assets were scanned for existing configured credential values. The scan found zero matches.

This pass is local. Production provider configuration and signed-in production writes still require their own verification.
