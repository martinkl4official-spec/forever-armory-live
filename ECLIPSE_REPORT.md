# Forever Armory Eclipse — Report

**Branch:** `eclipse/full-redesign`  
**Date:** 2026-12-07  
**Deploy:** not performed  
**Production DB migrate:** not performed

## Executive summary

Eclipse is a full-app redesign and feature expansion of Forever Armory: new visual language, shared app shell, redesigned Welcome/Auth/Home/Social chrome, Settings, Hero Compare, Home Advisor + Activity Journal, and Intelligence Progression/Advisor tabs — without inventing ForeverDB BiS or auto-deploying.

## New routes

| Route | Purpose |
|---|---|
| `/app/settings` | Visual quality, reduced motion, compact Home |
| `/app/compare` | Side-by-side factual hero stats |
| (existing) `/app/intelligence` | + `progression` + `advisor` tabs |

## Design system

- [`src/styles/eclipse.css`](src/styles/eclipse.css) — panels, shell, tabs, welcome aurora, actions, pulse
- Imported from [`src/styles.css`](src/styles.css)
- Identity remains obsidian + forged gold + Cinzel/Manrope (not a purple SaaS theme)

## Feature inventory

- Eclipse `AppShell` with independent scroll + offline banner
- Top bar: Lookup drawer, Notifications sheet, Settings link
- AppTabs social badge
- Home command center + Advisor tips + Journal + mobile QuickFab
- Rule-based Advisor (`src/lib/eclipse-advisor.ts`) — verified signals only
- Intelligence Progression checklist + progress rings + ForeverDB dungeon placeholder
- Shared talent build import by token + share summary cards
- Hero compare, Settings (quality/motion/compact), Party Intelligence teaser
- Social warband header on Eclipse shell
- Welcome/Auth/Onboarding/Lookup/404 Eclipse surfaces
- Slot heatmap, What’s New sheet, desktop `g` chords + `?` hints
- Warband primary-hero strip; dungeon stub catalog (no loot invent)

## Verification

- `tsc --noEmit`: clean
- Vitest: **58+** tests passed
- `vite build`: OK

## Still open

- Deeper Heroes paperdoll interior restyle beyond identity strip / chips
- Richer dungeon module when ForeverDB key arrives
- Authenticated visual QA pass across 320–1920
- Apply intel migration to production when you choose
