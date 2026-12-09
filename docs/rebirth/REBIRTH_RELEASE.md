# Forever Armory 6.0 — Rebirth release report

**Branch:** `codex/rebirth`  
**Baseline:** `c013f9d` (`eclipse/full-redesign`)  
**Date:** 9 December 2026  
**Deploy:** not performed (continuation instruction)

## Summary

Rebirth continues Codex’s incomplete redesign. The missing visual layer (shell, Heroes armory, Home/Settings CSS) and TypeScript blockers are finished. Navigation, information architecture, and Forever data integrations are preserved.

## Product IA

| Destination | Owns |
|---|---|
| Home | Personal overview, pursuits, journal, primary hero banner |
| Heroes | Character context: armory, optimize links, journey |
| Intelligence | Game reference: items, dungeons, BiS, talents, builds, wishlist |
| Social | Friends and Let’s Play |
| Settings (account menu) | Appearance, install, shortcuts, sources |

`/app/items` redirects into Intelligence (`items` / `dungeons` tabs).

## Visual system

- Display: Hedvig Letters Serif (local woff2)
- Body: DM Sans (local woff2)
- Shell: `rb-shell` / `rb-bar` / `rb-nav` (desktop top pills; phone bottom dock)
- Heroes: full-bleed portrait gallery, equipment groups, roster sheet
- Home: alpine citadel banner (`/art/armory-pass.webp`)
- Intelligence: archive masthead (`/art/archive.webp`)
- Icons: `/icons/rebirth-*.png`, favicon updated

## Technical checks

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | Pass |
| Vitest | 176 / 176 pass |
| Production build | Pass |
| Rebirth CSS in bundle | Confirmed (`rb-shell`, `heroes-page`, `armory-picture`, `personal-banner`, `archive-masthead`) |
| Art / fonts / icons in `.output/public` | Present |

## Defects fixed during continuation

1. Missing `heroes-rebirth.css` (runtime import with no file)
2. Empty `personal-rebirth.css`
3. Missing shell CSS for `rb-*` classes (invisible redesign)
4. `intelligence.tsx`: Lucide `Map` icon shadowed global `Map` constructor
5. `AppShell` no longer accepted `alerts` while Home/Social still passed it
6. Lookup `ArmoryTools` missing required `source`
7. Heroes custom shell / duplicate bottom tabs — unified on AppShell
8. Google font links removed in favor of local OFL fonts

## Known follow-ups

- Restyle Social to the personal-rebirth language
- Bring public lookup chrome fully onto `rb-shell`
- Optional: migrate remaining Eclipse utility classes off Home/Social copy
- Deploy only when Martin explicitly requests it

## How to review locally

```bash
npx vite preview --host 127.0.0.1
```

Sign in, then open Home → Heroes (armory portrait + equipment) → Intelligence (archive masthead) → Settings (account menu). On a phone width, confirm the bottom dock and scrollable content panes.
