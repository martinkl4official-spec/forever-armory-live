# Forever Armory Eclipse — Report

**Branch:** `eclipse/full-redesign`  
**Date:** 2026-12-07  
**Deploy:** not performed  
**Production DB migrate:** not performed

## Executive summary

Eclipse is a full-app redesign and mega feature expansion of Forever Armory: cinematic companion chrome, command-center Home, Intelligence depth, Social warband, desktop power tools (palette/chords), and device preferences — without inventing ForeverDB BiS or auto-deploying.

## New / expanded routes

| Route | Purpose |
|---|---|
| `/app/settings` | Quality, motion, compact, accent, density, focus, hide FAB |
| `/app/compare` | Side-by-side factual hero stats + swap |
| `/app/intelligence` | + progression, advisor, focus mode, build export |
| `/lookup` | + armory tools (copy/share/export/print) |

## Design system

- [`src/styles/eclipse.css`](src/styles/eclipse.css) — panels, shell, tabs, welcome aurora, density, focus, print
- Identity remains obsidian + forged gold + Cinzel/Manrope

## Feature inventory

- Eclipse `AppShell` + offline banner + lookup drawer + notifications
- Home command center, Advisor, journal, pinned roster, skeleton, QuickFab
- Heroes pin/favorites + ArmoryTools + Intel deep links
- Social PresenceStrip + warband pulse chips
- Rule-based Advisor (`eclipse-advisor.ts`) — verified signals only
- Intelligence Progression, SlotHeatmap, ShareBuildCard, dungeon stubs
- Command palette, NavChords (`g h/r/i/s/c/l/,`), KeyboardHints, What’s New v2
- Talent build export + gear duplicate
- PWA manifest “Forever Armory Eclipse”

## Verification

- `tsc --noEmit`: clean
- Vitest: **63+** tests (eclipse suite expanded)
- Research probe JSON left untracked on purpose

## Still open

- Authenticated visual QA 320–1920
- ForeverDB live when key configured
- Apply intel migration / deploy only on request
