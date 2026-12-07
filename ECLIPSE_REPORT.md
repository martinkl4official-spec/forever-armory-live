# Forever Armory Eclipse — Report

**Branch:** `eclipse/full-redesign`  
**Date:** 2026-12-07  
**Deploy:** not performed  
**Production DB migrate:** not performed

## Executive summary

Eclipse is a full-app redesign and mega feature expansion of Forever Armory: cinematic companion chrome, command-center Home, Intelligence depth, Social warband, desktop power tools, device preferences, exports, pins, notes, resume memory — without inventing ForeverDB BiS or auto-deploying.

## Commits since `intelligence/v4.1`

See `git log 788bcfa..HEAD --oneline` on `eclipse/full-redesign` (13+ deepen commits after the initial Eclipse ship).

## Hour deepen highlights

- Ctrl/Cmd+K palette (recents + resume) · top-bar opener · `g` chords · `?` · What’s New v2
- Pins · hero filter · local notes · empty-slot gaps · Armory copy/share/export/print
- Talent/gear export · duplicates · library filter · focus mode · provider badges
- Accents / density / FAB / reset · cross-tab sync · route memory
- Roster facts · Intel jump · dismissible Advisor tips · Copy Player ID · friend filter
- Compare wide + swap + deltas · offline restore · skip link · gold PWA theme

## Verification

- `tsc --noEmit`: clean
- Vitest: **70+** tests
- `vite build`: OK earlier in session

## Non-negotiables kept

- No secrets committed
- ForeverDB dormant without key
- No auto prod migrate / deploy

## Still open

- Authenticated visual QA 320–1920
- ForeverDB live when key configured
- Apply intel migration / deploy only on request
