# Forever Armory Eclipse — Report

**Branch:** `eclipse/full-redesign`  
**Date:** 2026-12-07  
**Deploy:** not performed  
**Production DB migrate:** not performed

## Executive summary

Eclipse is a full-app redesign and mega feature expansion of Forever Armory: cinematic companion chrome, command-center Home, Intelligence depth, Social warband, desktop power tools (palette/chords), device preferences, exports, pins, notes — without inventing ForeverDB BiS or auto-deploying.

## Hour deepen highlights

- Ctrl/Cmd+K command palette · `g` chords (+ lookup) · `?` hints · What’s New v2
- Pin favorites · Home pinned strip · hero filter · local hero notes
- Armory copy/share/export/print · talent + gear text exports · duplicates
- Settings accents / density / focus / hide FAB · cross-tab settings sync
- Roster facts · Intel quick jump · Provider badges · Copy Player ID
- Compare swap + deltas · Social PresenceStrip · Home greetings / skeletons

## Verification

- `tsc --noEmit`: clean
- Vitest: **68+** tests
- `vite build`: OK (earlier this session)

## Non-negotiables kept

- No secrets committed
- ForeverDB dormant without key
- No auto prod migrate / deploy

## Still open

- Authenticated visual QA 320–1920
- ForeverDB live when key configured
- Apply intel migration / deploy only on request
