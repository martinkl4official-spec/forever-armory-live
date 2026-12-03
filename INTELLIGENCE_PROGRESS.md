# Intelligence V4 — Progress

**Branch:** `intelligence/v4`  
**Baseline HEAD at branch start:** `463b214` (Details fix v2)  
**Vitest:** 9 files / 46 tests passed  
**tsc:** clean  
**ForeverDB:** unconfigured (`FOREVERDB_API_KEY` absent) — expected

## Stage status

| Stage | Status |
|---|---|
| A Protected foundation | done |
| B Data providers | done (Blizzard talents + Talents Forever + Wowhead + ForeverDB stub) |
| C Database | migration written (not applied to production) |
| D Talent Intelligence | done (calculator + save/share/load) |
| E Gear Intelligence | done (overview, Wowhead, history snaps, personal targets) |
| F Build Library | done (talent builds + gear sets) |
| G Intelligence UI / nav | done (`/app/intelligence` + AppTabs entry) |
| H Verification | in progress (build + reports) |
| I Reports | in progress |

## Key decisions

- Vendored Talents Forever class JSON under `src/data/talents-forever/` (CC BY 4.0 + NOTICE).
- ForeverDB adapter never calls API without `FOREVERDB_API_KEY`.
- AppTabs expanded to 4 columns (Home / Heroes / Intelligence / Social) — only authorized shell change.
- Item Details: single unobtrusive Wowhead Forever link only.
- No BiS invention; personal target sets labeled non-BiS.

## Production migration order

1. Ensure journey foundation migration already applied.
2. Apply `supabase/migrations/20261203145402_intelligence_v4_foundation.sql`.
3. Set env later: `FOREVERDB_API_KEY` (optional).

## Resume

Continue on `intelligence/v4`. Read `INTELLIGENCE_V4_REPORT.md` + this file. Do not re-research.
