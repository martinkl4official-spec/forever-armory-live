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
| Verify / docs | done |
| Hour deepen: palette, pins, export, accents, focus | done |
| Hour deepen 2: filter, notes, providers, greetings | done |
| Prod migrate / deploy | **not** done |

## Shipped in this update

- `src/styles/eclipse.css` — full-app Eclipse language (+ density / focus / print)
- `AppShell` — scroll shell, lookup drawer, notification sheet
- Redesigned Welcome, Auth, Home command center
- Social + Heroes chrome on Eclipse shell
- Settings — quality / motion / compact / accent / density / focus / hide FAB
- Hero compare (+ swap, race/realm, deep links)
- Intelligence tabs: Progression + Advisor (rule-based, no fake BiS)
- Command palette (Ctrl/Cmd+K), `g` chords (+ lookup), `?` hints
- Pin favorites, Home pinned strip, Armory copy/share/export/print
- Talent build text export, gear-set duplicate, Home skeleton
- Activity journal, AppTabs badges, Offline banner, QuickFab
- Advisor unit tests + pins/settings/export tests

## Non-negotiables kept

- No secrets committed
- ForeverDB still dormant without key
- No auto production migration / deploy
- Blizzard character contracts preserved

## Resume

Continue on `eclipse/full-redesign`. Prefer authenticated mobile QA next. Do not auto-deploy.
