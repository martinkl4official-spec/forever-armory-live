# Forever Armory Eclipse — Progress

**Branch:** `eclipse/full-redesign`  
**Started from:** `intelligence/v4.1` (`788bcfa`)  
**Session start:** 2026-12-07 ~18:45 local

## Status

| Wave | Status |
|---|---|
| 1 Design system + shell + Welcome/Auth | done |
| 2 Home / Heroes / Social Eclipse chrome | done |
| 3 Intelligence Progress + Advisor | done |
| 4 Settings, Compare, Lookup drawer, Journal, Notifications | done |
| Verify / docs | done (tsc + 55 tests + vite build) |
| Prod migrate / deploy | **not** done |

## Shipped in this update

- `src/styles/eclipse.css` — full-app Eclipse language
- `AppShell` — scroll shell, lookup drawer, notification sheet
- Redesigned Welcome, Auth, Home command center
- Social + Heroes chrome on Eclipse shell
- Settings (`/app/settings`) — quality / motion / compact home
- Hero compare (`/app/compare`)
- Intelligence tabs: Progression + Advisor (rule-based, no fake BiS)
- Activity journal on Home from equipment snapshots
- AppTabs badges for social alerts
- Advisor unit tests

## Non-negotiables kept

- No secrets committed
- ForeverDB still dormant without key
- No auto production migration / deploy
- Blizzard character contracts preserved

## Later adds in-session

- Shared build import by token
- Warband heroes strip on Social
- Dungeon stub catalog (no loot invent)
- Offline banner, QuickFab, view-transition polish
- Auth copy refresh

## Resume

Continue on `eclipse/full-redesign`. Prefer authenticated mobile QA + deeper Heroes paperdoll restyle next. Do not auto-deploy.
