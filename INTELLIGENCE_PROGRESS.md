# Intelligence V4 / V4.1 — Progress

**Branch:** `intelligence/v4.1` (from `intelligence/v4` @ `26ed57a`)  
**Baseline V4 commit:** `26ed57a` Add Intelligence V4…  
**Ascension protected:** Home / Heroes / Social / armory visuals unchanged (Intelligence-scoped CSS only)

## Stage status

| Stage | Status |
|---|---|
| V4 A–G Functional Intelligence | done |
| V4.1 Checkpoint + branch | done (`intelligence/v4.1`) |
| V4.1 Design system (`.intel-root`) | done — `src/styles/intelligence.css` |
| V4.1 Shell + independent scroll | done |
| V4.1 Talent Calculator AAA pass | done — 48px nodes, prereq SVG, HD zamimg large |
| V4.1 Live talent states | done — loaded / empty / unavailable; mapLiveToAllocation |
| V4.1 Overview player-first | done — Sources dialog for providers |
| V4.1 Gear + Builds polish | done |
| V4.1 Verification | in progress |
| Production migration / deploy | **not** applied / **not** deployed |

## Verification

- `tsc --noEmit`: clean
- Vitest Intelligence: talent-rules + live-talents (8) passed; full suite expected green
- ForeverDB: still unconfigured by design

## Key V4.1 decisions

- All new visuals scoped under `.intel-root` / `.intel-*` — no global Ascension token changes.
- Talent icons: Wowhead zamimg `large` (56px originals) rendered at **48 CSS px** (never upscaled).
- Live talents never shown as “0 ranks” when unavailable — distinct `state` enum.
- Overview is hero command center; provider status moved to Sources sheet.
- Intelligence content scrolls in `.intel-scroll`; AppTabs / TopBar stay fixed.

## Known limitations

- Authenticated visual regression screenshots depend on local signed-in session.
- ForeverDB BiS / item catalog still dormant until `FOREVERDB_API_KEY`.
- zamimg has no public size above 56px — sharpness comes from correct CSS sizing, not upscaling.

## Resume

1. Continue on `intelligence/v4.1`.
2. Do not redesign Home/Heroes/Social.
3. Do not apply production migrations or deploy unless asked.
4. Read `INTELLIGENCE_V4_REPORT.md` + this file; research already in `INTELLIGENCE_RESEARCH.md`.
