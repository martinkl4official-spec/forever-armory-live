# Forever Armory Eclipse — Report

**Branch:** `eclipse/full-redesign`  
**Date:** 2026-12-07  
**Deploy / prod migrate:** not performed

## Summary

Forever Armory Eclipse is a full-app redesign plus a dense companion expansion: command-center Home, Intelligence depth, Social warband, desktop power tools, device prefs, exports, pins, notes, resume memory — provenance-first, no fabricated BiS.

## Highlights

- Design system `eclipse.css` + AppShell + Welcome/Auth/Home/Heroes/Social
- Intelligence: progression, advisor, focus mode, exports, duplicates, library filter, provider badges, tab pulse
- Desktop: Ctrl/Cmd+K palette (recents + resume), `g` chords, `?`, top-bar opener
- Heroes: pins, filter, notes, empty-slot gaps, Armory tools, sync stamp
- Home: skeleton, greetings, roster facts, intel jump, dismissible tips
- Settings: quality/motion/compact/accent/density/focus/FAB/reset/restore tips
- Social: PresenceStrip, Copy Player ID, friend filter
- Compare: wide layout, swap, deltas, filter
- PWA Eclipse naming + gold theme-color

## Verification

`tsc` · Vitest 75+ · vite build OK

## Open

Authenticated visual QA · ForeverDB when keyed · migrate/deploy on request only
