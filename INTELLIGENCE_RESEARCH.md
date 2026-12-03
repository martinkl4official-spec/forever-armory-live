# PROJECT AZEROTH — INTELLIGENCE V4
## Research Report · Forever Armory Ascension

**Date:** 2026-12-03  
**Scope:** World of Warcraft: Forever (EU) · companion intelligence for Forever Armory  
**Production app:** https://forever-armory-live-auiw.vercel.app/app  
**Status:** Research complete · **no production integration · no deploy**

---

## Executive recommendation

Build Intelligence V4 as a **multi-source engine** with strict source provenance:

| Layer | Primary provider | Why |
|---|---|---|
| **Live character / equipped gear** | **Blizzard Battle.net Forever API** (already in app) | Official, free with existing keys, Forever namespaces work |
| **Item / dungeon / loot / BiS lists** | **ForeverDB API** (+ optional paid tier) | Forever-native JSON API with BiS, items, dungeons, attribution rules |
| **Talent trees & builds (data)** | **Talents Forever** JSON (`CC BY 4.0`) | Explicit reuse license, per-class exports, Forever trees + Legacy |
| **UX tooltips / deep links** | **Wowhead Power.js** (`domain=forever`) | Official permitted widget; not a bulk data API |
| **Optional sims / upgrade ranking** | **wowsims/forever** (MIT) via later phase | Open engine used by Swing Timer / SixtySim ecosystem |
| **Crowd observations** | **Everloot** (CC BY-SA 4.0 data) later | Player-verified drops; AGPL code implications if embedding |

**Do not scrape Wowhead or Icy Veins for BiS/talents.** Treat editorial sites as **human-readable references** and deep links only unless they publish a licensed feed.

**Do not invent BiS, drop rates, or talent builds.** Every recommendation row must store `source`, `license`, `game_build`, and `retrieved_at`.

---

## 1. Current Forever Armory architecture (inspected)

Stack: TanStack Start + React 19 + TanStack Query + Supabase SSR + Blizzard EU Forever.

### Blizzard integration (`src/lib/blizzard.server.ts`)

| Setting | Value |
|---|---|
| Host | `https://eu.api.blizzard.com` |
| Locale | `en_GB` |
| Auth | Client credentials (`BLIZZARD_CLIENT_ID` / `SECRET`) |
| Profile NS | `profile-forever-eu` |
| Dynamic NS | `dynamic-forever-eu` |
| Static NS | `static-forever-eu` |
| Slug | `{firstname}-{lastname}` lowercase, **no realm** |

**Currently fetched:** profile, equipment, character-media, item media icons.  
**Not fetched yet:** `/specializations` (talents), professions, encounters, quests — but community docs confirm Forever profile subresources exist.

### Models

- `EquippedItem.id` — Blizzard item id (critical join key for intelligence).
- `Character.className`, `level`, `spec?`, `items[]`.
- Heroes table caches display fields only (`first_name`, `last_name`, `character_key`, `class_name`, `spec`, `level`, `item_level`, media URLs) — **does not persist full equipment JSON today**.

### Supabase (`supabase/migrations/20261120200108_journey_foundation.sql`)

- `profiles` (username, permanent `player_id`)
- `heroes` (per-user Forever characters)
- `friendships`, `play_invites` (Party Intelligence foundation)

### Gaps vs Intelligence V4

1. No talent / specialization API usage beyond optional `active_spec` display string (`blizzard.server.ts` does not call `/specializations`).
2. Heroes cache is **summary-only** — no persisted equipment or item IDs; gear intelligence must live-fetch Blizzard or add `intel_hero_equipment_snap`.
3. No Wowhead / ForeverDB / Talents Forever wiring (inspect UI is Blizzard display strings only via `ItemInspectPanel.tsx`).
4. Social = 1:1 friends + Let’s Play (`friendships`, `play_invites`); no party/raid composition tables yet.
5. Spec is optional; BiS needs a reliable **spec key** (Blizzard `active_spec` + user override).
6. Sample icons in `sample-characters.ts` already use `wow.zamimg.com` — unrelated to live tooltip integration.

**Highest-leverage files for implementation:**  
`blizzard.server.ts`, `wow-types.ts`, `heroes.functions.ts`, `character-lookup.server.ts`, `supabase/migrations/20261120200108_journey_foundation.sql`, `social.functions.ts`, `ItemInspectPanel.tsx`.

---

## 2. Data source catalogue (verified Forever relevance)

### 2.1 Blizzard Developer API (Forever)

- **Docs / notes:** https://wowdb.dev/forever-api · https://mhuijskens.com/WoWForever/Api/ · https://api.ulminia.net/versions/forever/documentation
- **Cost:** Free (existing Battle.net app)
- **Provides:** Character, equipment, media, static items/talents indexes under `static-forever-*`, specializations with talent ranks
- **Does not provide:** Editorial BiS lists, dungeon “where to farm next” narrative, crowd drop rates
- **Forever-compatible:** Yes (namespaces `*-forever-eu`)
- **License / terms:** Blizzard API ToS — display/use for the app; do not re-syndicate Blizzard payloads as your own open dataset (ForeverDB explicitly avoids redistributing Blizzard armory data for this reason)

### 2.2 Wowhead Forever

- **Site:** https://www.wowhead.com/forever/
- **Talent calc:** https://www.wowhead.com/forever/talent-calc
- **Official tooltips:** https://www.wowhead.com/tooltips · widget `https://wow.zamimg.com/widgets/power.js`
- **Permitted integration:** Embed Power.js; link to `/forever/item=ID`, `/forever/spell=ID`, etc.; use `data-wowhead` with domain (docs list `classic`, locales, etc.; Forever pages use `/forever/…` URLs — PoC demo uses `domain=forever`)
- **Dynamic SPA:** call `$WowheadPower.refreshLinks()` after React paint
- **Not permitted / unsupported for us:** Unauthorized scraping of BiS guides or DB dumps; no published bulk “give me all Forever BiS JSON” API
- **PoC notes:**
  - `power.js` → HTTP 200
  - `nether.wowhead.com/tooltip/item/25?dataEnv=26` → JSON tooltip (appears Forever-related) — **undocumented**, treat as unstable, prefer official widget
  - HTML forever item pages may 403 to datacenter/bot UAs — another reason not to scrape

### 2.3 ForeverDB

- **Site / API:** https://foreverdb.net · https://api.foreverdb.net · https://foreverdb.net/developers
- **Forever-native:** Yes (client extraction + player addon observations)
- **Endpoints (key required except index):** items, spells, quests, vendors, dungeons, classes, sets, professions, **BiS** (`/api/v1/bis`, `/api/v1/bis/{spec}`), meta/build
- **Auth:** Battle.net login → API key · header `X-API-Key`
- **Cost:**
  - Free: 5,000 req/day · 30/min · **mandatory visible credit** + footer badge
  - $5.99/mo: 10k/day · 60/min · credit optional
  - $14.99/mo: 50k/day · 120/min
- **License:** GPL-3.0-style data with **attribution term**; third-party sources listed per record (`sources[]`)
- **Critical:** Does **not** proxy Blizzard armory/AH (ToS). Use Blizzard for characters.
- **PoC:** `GET /api/v1` → 200 catalog; `GET /api/v1/items/19019` without key → **401** (expected)

### 2.4 Talents Forever

- **Site:** https://talentsforever.com
- **Exports:** https://talentsforever.com/data.json · `/export/{class}.json` (verified Mage export)
- **License:** **CC BY 4.0** (credit + link). Blizzard text/icons remain Blizzard’s.
- **Content:** 9 class trees, ranks, prereqs/grid, Classic deltas, Legacy perks, racials, spellbooks
- **PoC:** Mage export downloaded successfully; structured trees with `row`/`col`/`max`/`desc[]`
- **Best fit:** Talent Intelligence dataset + offline sync into Supabase

### 2.5 Everloot

- **Site / repo:** https://everloot.app · https://github.com/Everloot/everloot
- **Data license:** CC BY-SA 4.0 · **Code:** AGPL-3.0
- **Strength:** Player-corroborated drops, talent tool, MCP mentioned
- **Caution:** AGPL copyleft if we embed their server code; prefer consuming **published data** under CC BY-SA with attribution, or link out

### 2.6 Open-source Forever tools (GitHub)

| Project | License | Role |
|---|---|---|
| [gimzdev/grimoire](https://github.com/gimzdev/grimoire) | GPL-3.0 | Forever talent calc + DB site; credits Talents Forever CC BY + others |
| [oppahansi/nltc](https://github.com/oppahansi/nltc) | MIT code | Flutter talent calc incl. Forever + Legacy |
| [jBeyondstars/EasyBIS](https://github.com/jBeyondstars/EasyBIS) | GPL-3.0 | In-game BiS from ForeverDB data |
| [Azumazu/GearGuide-Forever](https://github.com/Azumazu/GearGuide-Forever) | GPL-3.0 | Gear planner addon |
| [wowsims/forever](https://github.com/wowsims/forever) | MIT | Forever simulation engine (actively updated; PoC GitHub API OK) |

### 2.7 Simulators / upgrade finders (product sites)

- **SixtySim** https://sixtysim.com — Forever rankings + upgrade finder; fork of wowsims/forever; method docs disclose known-item limits
- **Swing Timer** https://swingtimer.com — browser sims; cites WoWSims Forever MIT + item DB build
- **MythicSim Forever** https://mythicsim.com/wow-forever — MIT Forever engine lineage

These are excellent **references / future partners**, not free bulk APIs. Prefer integrating **wowsims/forever** ourselves later rather than scraping their UIs.

### 2.8 Warcraft Logs / Archon

- Forever logging supported (Archon App). Useful for **performance** later, not for BiS item tables.
- No free “give me BiS JSON” feed identified for Armory V1.

### 2.9 Icy Veins Forever

- Active Forever gear/consumable guides (changelog current as of 2026-12-03).
- Editorial HTML; **no reuse license for automated ingestion**.
- Their own article warns Forever BiS lists are incomplete while Blizzard hides unobtained item stats — important product caveat.
- Use as **deep links** (“Read guide”) only unless we negotiate permission.

### 2.10 Other mentions

- Coach Carry / Conquest Capped / Method — editorial aggregation; same “link out, don’t scrape” rule.
- Classic CMaNGOS / QuestieDB — upstream of some ForeverDB records; prefer ForeverDB’s Forever-normalized API over raw Classic DBs.

---

## 3. Wowhead deep dive (permissions)

| Capability | Allowed? | Mechanism |
|---|---|---|
| Hover tooltips on our site | **Yes** | Official Power.js |
| Iconize / color / rename links | **Yes** | `whTooltips` options |
| Forever game version | **Yes** | Forever URLs + domain param in links |
| Item / spell / NPC / quest tips | **Yes** | Supported entity types per tooltips docs |
| Talent calculator **embed data pull** | **No public API found** | Link users to Wowhead talent-calc |
| Structured BiS feed | **No** | Not documented |
| Caching tip HTML forever offline | **Risky / unclear** | Prefer live widget; do not bulk-mirror DB |
| Scraping | **No** | Explicitly avoided in this research |

**Conclusion:** Wowhead is the **presentation enhancer**, not the **system of record**.

---

## 4. Comparison matrix

Scoring 1–5 (higher is better). Weights: Reliability 25%, Completeness 20%, Cost 20%, Legality/clarity 20%, Integration ease 15%.

| Provider | Rel. | Comp. | Cost | Legal | Ease | Weighted | Best use |
|---|---:|---:|---:|---:|---:|---:|---|
| Blizzard Forever API | 5 | 3 | 5 | 5 | 5 | **4.60** | Live heroes, gear, icons, talents snapshot |
| ForeverDB API | 4 | 5 | 4 | 4 | 4 | **4.20** | Items, loot, dungeons, BiS, enchants |
| Talents Forever JSON | 4 | 4 | 5 | 5 | 5 | **4.55** | Talent trees / offline talent DB |
| Wowhead Power.js | 5 | 2 | 5 | 5 | 5 | **4.35** | Tooltips + outbound links |
| wowsims/forever | 4 | 3 | 5 | 5 | 2 | **3.80** | Phase-2 upgrade sims |
| Everloot data | 3 | 3 | 5 | 4 | 3 | **3.55** | Crowd drop confirmation |
| Icy Veins / editorial | 3 | 4 | 5 | 2 | 1 | **2.95** | Human guides (link only) |
| Warcraft Logs | 4 | 2 | 4 | 3 | 2 | **3.05** | Phase-3 parse intel |

---

## 5. Cost analysis (target: low / free-first)

| Provider | Registration | Key | Free tier | Paid | Est. Armory cost |
|---|---|---|---|---|---|
| Blizzard | Battle.net dev portal | Client id/secret | Unlimited reasonable use | — | **$0** (already have) |
| ForeverDB | Battle.net login | API key | 5k/day + credit | $5.99 / $14.99 | **$0** initially; budget $6 if sync jobs grow |
| Talents Forever | None | None | Full JSON | — | **$0** + attribution |
| Wowhead tooltips | None | None | Widget | — | **$0** |
| Everloot | Optional | — | Public site/data | — | **$0** if link/consume licensed exports carefully |
| wowsims/forever | GitHub | — | MIT | — | **$0** eng time |
| Supabase storage | Existing | — | Within plan | — | Small JSON snapshots |

**Operating pattern to stay cheap:** scheduled server sync → Supabase tables → clients read our cache. Never hit ForeverDB/Wowhead on every page view.

---

## 6. Intelligence engine architecture (proposed)

```
┌──────────────────────────────────────────────────────────┐
│ Forever Armory (Ascension UI)                            │
│ Gear / Talent / Dungeon / Party / Advisor surfaces       │
└───────────────────────────┬──────────────────────────────┘
                            │ server functions only
┌───────────────────────────▼──────────────────────────────┐
│ Intelligence Orchestrator (server)                       │
│ - resolve hero snapshot (Blizzard)                       │
│ - join item_ids → catalog                                │
│ - compare vs BiS set (ForeverDB or curated)              │
│ - talent advice (Talents Forever + Blizzard spent ranks) │
│ - attach provenance on every tip                         │
└───────┬───────────────┬───────────────────┬──────────────┘
        │               │                   │
   Blizzard API    ForeverDB API      Talents Forever
   (live)          (catalog/BiS)      (trees JSON)
        │               │                   │
        └───────────────┴─────────► Supabase intel_* tables
                                    (versioned caches)
```

### Provenance object (required on every recommendation)

```ts
type IntelProvenance = {
  source: "blizzard" | "foreverdb" | "talentsforever" | "wowhead-link" | "curated";
  sourceUrl?: string;
  license: string;
  gameBuild?: string;
  retrievedAt: string; // ISO
  confidence: "verified" | "editorial" | "simulated" | "incomplete";
};
```

### Separation rule

- **Verified game data:** ids, stats from Blizzard/ForeverDB/client exports  
- **Editorial recommendations:** BiS ranks, guide opinions — always labeled  
- **Simulated:** wowsims outputs — labeled with engine commit  

---

## 7. Proposed database structure (additive migrations later)

```text
intel_sources                — registry of providers + licenses
intel_sync_runs              — job log (provider, build, counts, errors)

intel_items                  — item_id PK, name, slot, ilvl, sources jsonb, build
intel_item_sources           — acquisition (dungeon, boss, quest, vendor, craft)
intel_dungeons               — dungeon/raid metadata + loot refs
intel_bis_sets               — class/spec/mode/level/phase
intel_bis_slots              — set_id, slot, item_id, rank, ease, provenance

intel_talent_trees           — class, tree, build
intel_talents                — talent rows/cols/ranks/text hash
intel_talent_builds          — curated/imported builds + provenance

intel_hero_equipment_snap    — hero_id, synced_at, items jsonb (ids+slots)
intel_hero_talent_snap       — hero_id, synced_at, specialization payload
intel_recommendations        — cached tips per hero (ttl)

Attribution footers driven by which sources appear in a response.
```

Join key everywhere: **Blizzard `item.id`** already on `EquippedItem`.

---

## 8. Automatic synchronization strategy

| Dataset | Cadence | Method |
|---|---|---|
| Hero equipment / talents | On user refresh + max every N minutes | Blizzard profile endpoints |
| ForeverDB catalog / BiS | Daily off-peak cron (Vercel cron or GitHub Action) | Paginated API → upsert |
| Talents Forever JSON | Daily or on `generated` field change | Fetch `data.json` / per-class |
| Wowhead | Live widget only | No bulk sync |
| wowsims presets | Manual/CI when upgrading engine | Pin git commit |

**Client:** read Supabase/intel caches.  
**Server:** only provider with secrets (Blizzard, ForeverDB key).

---

## 9. Proof-of-concept experiments (isolated)

Location: `research/intelligence-v4/poc/`  
**Not wired into production routes.**

| # | Experiment | Result |
|---|---|---|
| 01 | Talents Forever Mage export | **SUCCESS** — JSON trees downloaded |
| 02 | ForeverDB `/api/v1` index | **SUCCESS** — public catalog |
| 03 | Wowhead Forever surfaces | **MIXED** — `power.js` OK; some HTML tip paths 404 |
| 04 | Everloot homepage | **SUCCESS** |
| 05 | ForeverDB item without key | **EXPECTED 401** |
| 06 | Local Blizzard env presence | Documented without calling secrets |
| 07 | Nether tooltip endpoints | **SUCCESS** on undocumented nether tip JSON — **not endorsed for prod bulk use** |
| 08 | Offline gear-gap comparator | **SUCCESS** algorithm demo (placeholder BiS ids except match case) |
| 09 | HTML Power.js Forever demo | **Created** `09-wowhead-tooltip-demo.html` (open locally) |
| 10 | wowsims/forever GitHub | **SUCCESS** — MIT, recently updated |
| 11 | Talents Forever `data.json` HEAD | **SUCCESS** |

### Failed / incomplete on purpose

- Live ForeverDB BiS pull for a real hero — **blocked until API key registration** (not fabricated).
- Blizzard `/specializations` live call in this research pass — deferred to avoid logging tokens; docs confirm endpoint.
- Wowhead HTML scrape — **not attempted**.

---

## 10. Security considerations

1. ForeverDB + Blizzard secrets **server-only** (same pattern as `blizzard.server.ts` / `supabase.server.ts`).
2. Never expose ForeverDB key to the browser.
3. Rate-limit sync jobs; respect 30–120 rpm ForeverDB caps.
4. Attribution compliance = product requirement (footer badge).
5. Do not store Blizzard payloads in a redistributable “open dataset.”
6. Sanitize any HTML from tooltip endpoints if ever cached (XSS).
7. GPL/AGPL: prefer **data** consumption + attribution over vendoring AGPL servers into Armory.

---

## 11. Product roadmap (modules)

Preserve Ascension visuals + mobile-first PWA.

### Phase A — Foundations (1–2 weeks)
- Additive Supabase intel tables
- ForeverDB key (free) + attribution footer
- Sync jobs: items subset + BiS for user’s classes
- Import Talents Forever JSON
- Wowhead Power.js on item names in Details sheet
- Persist equipment snapshots on hero refresh

### Phase B — Gear Intelligence
- Slot gap vs ForeverDB BiS (PVE/PVP, level-aware)
- “Where to get it” from item sources
- Enchant suggestions from BiS payload
- Confidence banners when Forever item stats still hidden

### Phase C — Talent Intelligence
- Interactive tree from Talents Forever data
- Compare Blizzard spent ranks vs recommended build packs
- Level-by-level spend order (from TF / curated packs with provenance)

### Phase D — Dungeon & Progression Intelligence
- Map missing BiS pieces → dungeons/quests
- Per-hero “next upgrade” queue
- Leveling gear bands (ForeverDB level param)

### Phase E — Party Intelligence
- Use `friendships` / `play_invites`
- Intersect missing loot across party
- Shared dungeon recommendations

### Phase F — Build Library + Azeroth Advisor
- Save/share builds
- Single Advisor chat-like panel that only speaks from provenance-backed tips
- Optional wowsims upgrade ranking (advanced)

---

## 12. Unsupported / rejected approaches

| Approach | Why rejected |
|---|---|
| Scraping Wowhead BiS HTML | ToS / brittle / bot 403s |
| Scraping Icy Veins | No license; editorial |
| Treating Classic Era DBs as Forever truth | Forever talent/item deltas are large |
| SimulationCraft retail | No Forever support |
| Calling ForeverDB from the browser | Key leak + rate limits |
| Inventing BiS while items are still “hidden” by Blizzard | False confidence |

---

## 13. Recommended technical solution (summary)

1. **Keep Blizzard** as the live hero source; extend with `/specializations` when implementing Talent Intelligence.  
2. **Register ForeverDB free API** for Forever-native items, loot, dungeons, BiS; cache server-side; show required credit.  
3. **Vendor Talents Forever JSON** (CC BY) into versioned Supabase tables.  
4. **Add Wowhead Power.js** for Forever tooltips + deep links (not as database).  
5. **Build a provenance-first recommendation service** joining `EquippedItem.id` → BiS/loot.  
6. **Defer sims** to Phase F with `wowsims/forever`.  
7. **Link** Icy Veins / Wowhead guides; never scrape.  
8. **Ship nothing to production** until Phase A schema + sync spike is reviewed.

---

## 14. Remaining limitations

- Forever still reveals item stats over time → BiS completeness fluctuates.
- Free ForeverDB quotas may force paid tier once Advisor is popular.
- Spec detection must be solid (Blizzard `active_spec` + user override).
- GPL attribution/compliance needs legal-friendly UI copy.
- Nether Wowhead tip JSON is convenient but **undocumented** — widget-first policy.
- No ForeverDB key was created in this research pass → live BiS PoC pending your approval to register.

---

## 15. Verified source URL index

- https://forever-armory-live-auiw.vercel.app/app
- https://develop.battle.net/
- https://wowdb.dev/forever-api
- https://mhuijskens.com/WoWForever/Api/
- https://api.ulminia.net/versions/forever/documentation
- https://www.wowhead.com/tooltips
- https://www.wowhead.com/forever/
- https://www.wowhead.com/forever/talent-calc
- https://wow.zamimg.com/widgets/power.js
- https://foreverdb.net/developers
- https://api.foreverdb.net/api/v1
- https://talentsforever.com/about
- https://talentsforever.com/data.json
- https://talentsforever.com/export/mage.json
- https://everloot.app
- https://github.com/Everloot/everloot
- https://github.com/wowsims/forever
- https://github.com/gimzdev/grimoire
- https://github.com/oppahansi/nltc
- https://github.com/jBeyondstars/EasyBIS
- https://sixtysim.com/method/
- https://swingtimer.com/
- https://www.icy-veins.com/wow-forever/
- https://www.archon.gg/wow-forever/articles/help/how-to-upload-logs-for-wow-forever-on-warcraft-logs

---

## 16. Artifacts produced by this research

- `INTELLIGENCE_RESEARCH.md` (this file)
- `research/intelligence-v4/poc/*` — isolated experiments and tooltip demo HTML

**No production code paths modified. No deploy. No commit required by this research.**

---

*Fan project research for Forever Armory. Not affiliated with Blizzard Entertainment. World of Warcraft is a trademark of Blizzard Entertainment, Inc.*
