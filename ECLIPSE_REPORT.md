# Forever Armory Eclipse — Report

**Branch:** `eclipse/full-redesign`  
**Date:** 2026-12-07  
**Deploy / prod migrate:** not performed

## Summary

Forever Armory Eclipse is a full-app redesign plus a dense companion expansion on top of Intelligence V4.1: command-center Home, Intelligence depth, Social warband, desktop power tools, device prefs, exports, pins, notes, resume memory — provenance-first, no fabricated BiS.

## Verify

- `tsc --noEmit`: clean  
- Vitest: **76** tests / 29 files  
- `vite build`: OK  
- ~25 commits ahead of `788bcfa` on this branch

## Standouts from the hour deepen

- **Ctrl/Cmd+K** command palette (recents + resume) + top-bar opener + `g` chords + `?`
- **Pins**, hero filter, local notes, empty-slot gaps, Armory copy/share/export/print
- **Talent/gear export** + duplicates + library filter + focus mode + provider badges
- **Settings**: accent, density, FAB, reset, restore Advisor tips
- **Home**: skeleton, greetings, roster facts, intel jump, dismissible tip tones
- **Social**: PresenceStrip, Copy Player ID, friend filter
- **Compare**: wide, swap, deltas, filter, EmptyGuide
- PWA Eclipse naming + gold theme-color

## Open

Authenticated visual QA · ForeverDB when keyed · migrate/deploy only on request
