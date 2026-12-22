# Forever Armory UI Evolution

## Baseline and scope

The UI branch starts from `e4049df`. The APEX V5.2 changes remain in the original checkout. The baseline uses the committed app routes and local fixture responses with isolated heroes and friends.

## Audit and redesign proposal

| Screen | Baseline | Redesign |
| --- | --- | --- |
| Home | The campsite and roster share artwork, but shortcuts sit outside the composition and the mobile roster comes after a tall scenic stage. | Bring shortcuts into the scene, place the selected hero’s Armory action next to their identity, retain a readable textured roster, and make the roster reachable without traversing the entire page on a phone. Keep static character art and Learning in the global navigation. |
| Heroes | The separate illustrated hero banner takes space before equipment and repeats the page context. | Put roster controls and hero views into one compact toolbar. Keep the character and equipment together, with item inspection, Refresh, Optimize, Journey and Talents in their existing flows. Give the roster sheet a fixed header and one scrolling list. |
| Intelligence | Three loot shortcuts duplicate a thirteen-tool menu, and the active tool lacks a clear relationship to its group. | Give desktop a grouped tool index and phones a labeled grouped chooser. Retain the current tool, URL, hero and class controls, focus preference, and all thirteen tool views. |
| Social | The tall Hearth header pushes friends and invitations down. Adding a friend occupies a separate disclosure in the reading flow. | Use a compact illustrated header, keep Friends and Invitations in one switcher, and put Add friend in the action bar with a focused dialog. Keep Player ID sharing, invite statuses, friend search, inspection and removal. |
| Settings | Appearance puts every preference in one continuous list. | Keep the three URL-addressable categories and group Appearance into theme, display, and workspace preferences. Preserve device-local saving, transition behavior, restore controls and source diagnostics. |
| Learning, Map Table, Compare, Lookup and onboarding | These screens already own distinct workflows. | Preserve their routes and feature entry points. Check them against the shared navigation and viewport changes. Map Table remains an entry from Learning Room. |

## Interaction and responsive criteria

The mobile dock and Learning shortcut remain reachable. Controls wrap at small widths, use visible keyboard focus, and keep a clear selected state. The Armory uses static portraits. Existing reduced-motion, theme wipe, and hold-to-confirm behavior remains available. The stage regressions cover routes, hero selection, item inspection, talent allocation, Social dialogs, Settings persistence and safe-area clearance.

## Implemented changes

- **Home.** The campsite, roster and shortcuts now share one frame and one scene. Open Armory follows the selected hero. Phones get an in-scene shortcut to the full roster, while desktop keeps the roster visible beside the hero lineup. The loading, empty and retry states remain available.
- **Heroes.** One compact header combines roster selection with Armory, Optimize, Talents and Journey. Equipment keeps the portrait and list views. The selected slot's name and item level now appear above the equipment grid, where they can be read without scrolling past the portrait. The My Roster sheet keeps its own scrolling list, search and management controls.
- **Intelligence.** The thirteen tools now share one navigation pattern per viewport. Desktop has a grouped index with a visible current tool. Smaller screens use a grouped native chooser. Hero and class selectors stay next to the relevant tool. Existing tab URLs, item search links and Focus remain available.
- **Social.** The Hearth artwork and own Player ID share a compact header. Friends and Invitations remain deep-linkable. Add a friend opens a dialog with Player ID validation, inline errors, and a return to the friends list when sent. Play invitations, statuses, shared heroes and friend removal use the existing actions.
- **Settings.** Appearance separates Theme & motion, Display and Workspace. The phone category picker fits in one row. Preferences still save on the device. App & shortcuts, Sources, theme wipe, accent, motion and restore controls keep their existing behavior.

The changes share masthead spacing, visible focus, action sizes and surface tokens. Existing query functions, route guards, database schemas and deployment configuration were kept intact. The approved campsite and lodge illustrations, item icons and static portrait components were reused.

## Before and after

Screenshots use the same local fixture at 390 × 844 and 1440 × 960. The sample roster has no Blizzard render URLs, so the images show the actual portrait fallback. Talent icons use the existing icon source.

| Screen | Phone before | Phone after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Home | [Before](docs/ui-evolution/before-home-390.jpg) | [After](docs/ui-evolution/after-home-390.jpg) | [Before](docs/ui-evolution/before-home-1440.jpg) | [After](docs/ui-evolution/after-home-1440.jpg) |
| Heroes | [Before](docs/ui-evolution/before-heroes-390.jpg) | [After](docs/ui-evolution/after-heroes-390.jpg) | [Before](docs/ui-evolution/before-heroes-1440.jpg) | [After](docs/ui-evolution/after-heroes-1440.jpg) |
| Intelligence | [Before](docs/ui-evolution/before-intelligence-390.jpg) | [After](docs/ui-evolution/after-intelligence-390.jpg) | [Before](docs/ui-evolution/before-intelligence-1440.jpg) | [After](docs/ui-evolution/after-intelligence-1440.jpg) |
| Social | [Before](docs/ui-evolution/before-social-390.jpg) | [After](docs/ui-evolution/after-social-390.jpg) | [Before](docs/ui-evolution/before-social-1440.jpg) | [After](docs/ui-evolution/after-social-1440.jpg) |
| Settings | [Before](docs/ui-evolution/before-settings-390.jpg) | [After](docs/ui-evolution/after-settings-390.jpg) | [Before](docs/ui-evolution/before-settings-1440.jpg) | [After](docs/ui-evolution/after-settings-1440.jpg) |

## Secondary screens and scope

Compare, Learning Room, Map Table and hero onboarding were included in the viewport matrix. Welcome, account registration and login, and Lookup rendered at 390 and 1440 px in an anonymous fixture. The built app without provider credentials redirects guarded routes to public Lookup, which served successfully. The legacy Items redirect remains implemented by its route. Its signed-in browser handoff was outside the fixture router and covered by the routing tests.

The fixture uses isolated account and roster data. It verifies control behavior, navigation, presentation and client-side response handling. A live signed-in hero session, external service mutations, live Blizzard portraits and physical device safe-area insets were unavailable. Headless WebKit provides an additional browser engine check.


## Regression results

| Check | Result |
| --- | --- |
| Baseline unit suite | 202 passed across 40 files before redesign. |
| Stage routing and Learning Room regressions | 21 passed across 2 files. |
| Final TypeScript and unit suite | TypeScript exited successfully. 202 tests passed across 40 files. |
| Local production build | Client, SSR and Nitro output generated successfully. The retry succeeded after stopping the local preview server that had a Windows file lock. Vite still reports the baseline large Learning chunk. APEX has separate work for that bundle. |
| Responsive route matrix | Nine routes passed at 320, 390, 768, 1024 and 1440 px in Chrome and WebKit. Checks covered document and main-content widths and mobile dock clearance. |
| Phone and desktop browser interactions | Both engines passed at 390 and 1440 px. The flow changed the Home hero and checked its Armory URL, searched and selected a hero in My Roster, opened and closed an item sheet with focus returning to the item, added and reset a talent point, changed an Intelligence tool, submitted invalid and valid Player IDs, sent and cancelled a play invitation, dismissed friend removal, and confirmed a theme change persisted on reload. |
| Public route smoke | Welcome, registration, login and Lookup passed at 390 and 1440 px in Chrome with anonymous fixture data. The local production build served Lookup and redirected guarded routes as expected with no provider credentials. |

During interaction testing the new equipment readout could move the grid while the mouse hovered a slot. The final readout uses one stable line and truncates long names. The full item name remains available on the slot and in its inspection sheet. The desktop WebKit item interaction passed on rerun.

The changes are local on `codex/ui-evolution`. The uncommitted APEX work remains on its original checkout. The UI branch was neither pushed nor deployed.
