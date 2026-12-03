# Intelligence V4 / V4.1 — Implementation Report

**Branch:** `intelligence/v4.1`  
**Date:** 2026-12-03  
**Production deploy:** not performed  
**ForeverDB live auth:** not verified (key pending)

---

## V4.1 Premium Experience Overhaul

Intelligence-only visual and UX rewrite. Ascension Home / Heroes / Social untouched.

| Area | Change |
|---|---|
| Design system | Scoped `src/styles/intelligence.css` under `.intel-root` |
| Shell | Compact hero portrait context + refined internal tabs |
| Scroll | Independent `.intel-scroll` content pane; chrome + AppTabs fixed |
| Talent Calculator | 48px HD nodes (zamimg large 56px originals), prereq SVG links, mobile sheet |
| Live talents | States `loaded` / `empty` / `unavailable`; no fake “0 ranks”; Load live + compare overlay |
| Overview | Player command center; providers moved to Sources dialog |
| Gear | Slot groups, rarity borders, factual compare, history via `capturedAt` |
| Builds | Premium cards with tree distribution + share/delete |

**Asset note:** Public zamimg max is 56px (`large`). Icons are rendered at ≤48 CSS px so they are never upscaled.

**Build:** `tsc` clean · Intelligence vitest 8/8 · `vite build` OK

---

## Executive summary

Forever Armory now includes a dedicated **Intelligence** section with:

- Forever **Talent Calculator** (Talents Forever CC BY 4.0 data for all 9 classes)
- **Live Blizzard specialization fetch** (additive; graceful when unavailable)
- **Gear Intelligence** from existing Blizzard equipment (snapshots, personal targets, Wowhead links)
- **Build Library** (talent builds + gear sets, share tokens, RLS-ready schema)
- **Provider registry** with ForeverDB prepared but disabled until `FOREVERDB_API_KEY`

Ascension screens were not redesigned. The only existing-shell change is a fourth AppTabs entry and a minimal Wowhead link on item Details.

---

## Implemented functionality

| Module | Status |
|---|---|
| Intelligence Overview | Done — player command center (V4.1); Sources dialog for providers |
| Talent Calculator | Done — allocate/remove/reset, tier + prereq validation, AAA presentation |
| Talent builds CRUD / share | Done — Supabase-backed when configured |
| Live talent compare / load | Done — Blizzard `/specializations` when credentials work |
| Gear overview | Done — slot-grouped equipped list from Blizzard refresh |
| Gear compare | Done — factual id compare + Wowhead; no invented deltas |
| Equipment history | Done — fingerprint-deduped snapshots |
| Personal target gear sets | Done — explicitly not BiS claims |
| Wowhead Power.js | Done — Intelligence + Details link |
| ForeverDB adapter | Done — unconfigured path; no fake BiS |

---

## Providers

| Provider | Status without ForeverDB key |
|---|---|
| Blizzard Forever EU | Available when env credentials set |
| Talents Forever | Available (vendored JSON) |
| Wowhead widget | Available |
| ForeverDB | **unconfigured** — no unauthorized calls |

---

## Architecture

```
/app/intelligence  → Intelligence UI (tabs: overview|talents|gear|builds)
src/lib/intelligence/*  → types, talent-rules, wowhead, providers/*
src/lib/intelligence.functions.ts → server functions (RLS via user session)
src/data/talents-forever/* → CC BY 4.0 class exports + NOTICE.md
supabase/migrations/20261203145402_intelligence_v4_foundation.sql
```

Provenance fields accompany talent data and provider reports. Recommendations that do not exist (BiS) are not fabricated.

---

## Database

**Migration file:** `supabase/migrations/20261203145402_intelligence_v4_foundation.sql`

**New tables:** `intel_sources`, `intel_sync_runs`, `intel_talent_builds`, `intel_gear_sets`, `intel_hero_equipment_snaps`, `intel_hero_talent_snaps`, `intel_build_plans`

**RLS:** owner CRUD; shared rows readable only when `share_enabled` + token set.

**Production apply order:**

1. Confirm `20261120200108_journey_foundation.sql` applied.
2. Apply `20261203145402_intelligence_v4_foundation.sql` via Supabase CLI/dashboard.
3. Do not auto-apply from this agent.

---

## New routes & nav

- Route: `/app/intelligence` (`src/routes/app/intelligence.tsx`)
- AppTabs: Home · Heroes · **Intelligence** · Social (`grid-cols-4`, indicator `w-1/4`)

---

## Modified / added files (high level)

**Added:** intelligence lib, providers, TalentCalculator, WowheadItemLink, intelligence route, migration, talent data JSON, tests, research/report/progress docs, Dev Station files (pre-existing WIP retained on branch).

**Modified:** `AppTabs.tsx`, `ItemInspectPanel.tsx` (Wowhead link only), `package.json` (station script from prior WIP), `routeTree.gen.ts`.

---

## Tests & quality

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npx vitest run` | **46** tests pass (includes talent-rules) |
| Production `vite build` | See verification log in session |
| ForeverDB absent | Provider reports `unconfigured`; app continues |

---

## ForeverDB activation (later)

1. Register at https://foreverdb.net/developers  
2. Set server env `FOREVERDB_API_KEY` (never `VITE_` / client)  
3. Add footer attribution badge (required on free tier)  
4. Call `foreverDbFetchJson` / sync jobs; flip `intel_sources.foreverdb` status after a successful authenticated response  
5. Do not claim BiS until live responses are verified  

---

## Deployment prerequisites

- Apply intelligence migration to the target Supabase project.
- Existing Blizzard + Supabase env vars unchanged.
- Optional: `FOREVERDB_API_KEY`.
- Ship via Forever Ship Console 2.0 when ready — **not auto-deployed**.

## Rollback

1. Revert/remove `/app/intelligence` route + AppTabs fourth entry.  
2. Drop new `intel_*` tables only if necessary (additive; safe to leave empty).  
3. Remove Wowhead link from `ItemInspectPanel` if desired.  
4. Git: reset/revert `intelligence/v4` commits.

---

## Known limitations

- ForeverDB BiS / dungeon modules not live (key pending).
- Live talent payload shape may vary; UI handles empty/unavailable.
- Build plans table exists; UI focuses on talent builds + gear sets first.
- Visual regression screenshots of authenticated desktop/mobile not captured in this pass (auth boundary); nav change is intentional.

## Remaining roadmap

- ForeverDB sync + BiS UI after key  
- Dungeon / Party / Advisor modules  
- Optional wowsims/forever upgrade ranking  
- Richer live-vs-saved talent diff UI  

---

*Ascension baseline protected. Intelligence is additive.*
