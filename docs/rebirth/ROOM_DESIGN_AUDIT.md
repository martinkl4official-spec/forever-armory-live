# Forever Armory room design audit

## Direction

Make Forever Armory feel like an adventurer’s lodge. Keep the campsite as the place where you choose a hero. Put the Learning Room one tap away and make it the main reference area. Each room earns its place by helping the player do something they already came to do.

The references suggest three approaches to the same interior language. The first uses shelves and a window to frame a quiet study. The second pulls furniture and lights toward a shared hearth. The third uses a broad fireplace and trophy wall as the room’s focal point. Carry over the warmth, material contrast, and clear focal points into original room layouts and artwork.

## What the current app supports

| Area | Finding | Proposed change |
| --- | --- | --- |
| Home | The campsite already supports selecting a saved hero, opening their Armory, and resuming their journey. | Add a compact room directory. Carry the selected hero into room links and preserve it on return. |
| Heroes | The static portrait, gear slots, inspection, roster and refresh already provide an Armory experience. | Refine the backdrop and equipment presentation. Keep item quality, data freshness and touch targets easy to read. |
| Intelligence | Spellbook, class changes, talents, item search, loot and planning sit behind a single tool selector. | Give class learning its own route. Keep item lookup, rankings and planning as direct links from the places where they are relevant. Preserve existing links. |
| Social | The Warband already supports friend search, shared hero inspection and invitations. | Use the Hearth as its visual identity. Keep pending invites near the top and show an invitation badge in navigation. |
| Compare | Side-by-side numeric comparison works well as a utility. | Keep it accessible from Heroes. A separate room would add a navigation step for the same task. |
| Welcome, lookup and settings | These screens serve short tasks. | Use the shared typography, materials and controls. Keep the search, forms and settings in the foreground. |

## Room concepts

- **Campsite** — Static hero lineup, roster and quick entrances to the lodge. Treat the current campsite art as the exterior.
- **Learning Room** — A low amber lamp, deep shelves and a large reading table establish the scene. The class selector sits beside the artwork on desktop and directly below a short scene on phones.
- **Armory** — A stone outfitting room with oak racks and cool light behind the hero. Gear and inspection remain the active elements.
- **Warband Hearth** — Timber, benches and a warm central fireplace. Friends and invitations take priority over the painting.
- **Map Table** — A later extension for saved gear goals and dungeon sources. Use the existing planning and loot tools as the basis. Promote it to a full room only if players use those workflows regularly.

Use a wide illustration for each room plus a deliberate phone crop. Keep controls as HTML over or beside the art, with a consistent room list for direct navigation. Static scenes suit the current portraits and simplify loading and touch interaction. Decorative room hotspots can be added later if each has an equivalent visible link and keyboard action. A walkable lodge would add camera, asset and accessibility work, so it belongs outside the first release.

## Learning Room

1. **Class overview.** Open on the selected hero’s class when available. Allow browsing any class independently. Each class gets a concise role and resource overview, a specialization summary and links to its spellbook and talents.
2. **Spellbook.** Group ranks under one ability. Add search by name and filters for spell line and required level when the source provides it. Offer an “At my level” view and an “All levels” view. Keep the detail view shareable with a URL that includes class and spell.
3. **Spell detail.** Lead with a short explanation of what the spell does and when it is useful. Show verified rank, level and mechanics from the source when available. Keep the source link and version or checked date visible. A compact sheet works well on phones.
4. **Talents and class changes.** Link to the existing talent experience and class changes from the class page. Give these their own sections after the core spellbook works. Keep recommendations tied to the Forever ruleset and indicate when text has been editorially reviewed.
5. **Level milestones.** Once level and rank coverage is reliable, show the next few unlocks for the selected hero. Add a comparison of ranks only where corresponding fields are present.

For the first walkthrough, choose Haal on Home, enter the Learning Room, land on Hunter, look up Mend Pet and expand its ranks. Then switch to another class without changing the hero selected on Home. Test the same path directly from a shared spell link.

## Content and data

The current spellbook already gets class abilities and spell ranks through server functions, filters by name and spell line, and loads spell details when opened. It currently presents ranks as individual rows. Talent data has a separate provider. Reuse these sources and query keys when splitting out the Learning Room.

Build a coverage table for every class in the app before promising completeness. Check ability counts, missing descriptions, rank sequences, level requirements, spell lines and source links. Validate level filters against requirements supplied by the source. Keep curated class introductions and learning notes in versioned local content so they remain available during provider errors. Mark missing fields as unavailable and preserve previously loaded reference data on a failed refresh. Distinguish original explanations from provider descriptions and link back to the provider. Keep dynamic loot and rankings outside the core learning path.

## Release order and acceptance

1. **Prototype one complete class.** Create the original Learning Room illustration, navigation entry and Hunter walkthrough. Verify class selection, spell search, grouped ranks and direct links.
2. **Expand class coverage.** Audit every supported class and publish reviewed overview content. Move users toward the Learning Room from the spellbook entry inside Intelligence and keep existing links functional.
3. **Unify the lodge.** Add matching Armory and Hearth treatments, connect them to the campsite, and revisit the Map Table after observing real use.

Check the first release at narrow phone, tablet and desktop widths with touch and keyboard. Cover long names, no selected hero, missing spell details, stale data and provider errors. Confirm that deep links open the right class or spell, room art does not delay the first useful controls, text remains readable over the scene, and selection survives a return to the campsite.

## Map Table entrance in the Learning Room

Place an ornate map table prominently inside the Learning Room illustration, with a clearly labeled, keyboard-accessible entrance on the table and a visible link beside the scene. When selected, the map should feel like it opens into the dedicated Map Table room. Use a short transition inspired by an unfolding map, with a direct transition for reduced motion. Keep the selected hero when entering and returning. On phones, keep the visible link within easy reach even when the artwork is cropped. The Campsite entrance also remains available.

## Interaction and motion design

Use the existing controls and reduced-motion preference. Animate feedback when it clarifies a state change. Keep control dimensions, focus, accessible names and navigation stable.

| Interaction | Placement and behavior |
| --- | --- |
| Dark mode wipe | Apply to a real theme switch in Settings only. The app already uses a dark palette, so a light palette and contrast pass are prerequisites. Reveal the new theme from the switch when supported and apply it instantly otherwise. |
| Checkmark draw | Confirm actions such as copying a spell link or saving a pin after success. Pair the drawn checkmark with readable status text. |
| Toggle squash | Briefly compress the Settings switch thumb during a toggle. Keep the hit area and checked state stable. |
| Button to progress | Keep the button width steady while Refresh, Save or Send is pending. Show a spinner for indeterminate work and a progress bar only when real progress is available. Restore the action and show the error if it fails. |
| Hold to confirm | Reserve for consequential actions such as removing a friend. Offer a regular accessible confirmation dialog too. Cancel incomplete holds on release, pointer cancellation or blur. |
| Origin-aware menu | Open menus from the side next to their trigger after collision handling. Build on the existing dropdown primitive and preserve Escape and focus restoration. |
| Magnetic button | Use a small visual pull on the Map Table entrance or another primary action for fine pointers. Keep the actual hit target in place. Skip the effect for touch, keyboard and reduced motion. |
| Search expand | Expand the Learning Room spell search into reserved space and focus the input. Keep search easy to find on phones and preserve the query until cleared. |
| Skeleton handoff | Reserve the geometry of the roster, Armory and Learning Room before data arrives. Replace placeholders with content in place, keep cached content visible during refresh, and give errors and empty results their own states. |

First apply Search Expand and Skeleton Handoff to the Learning Room, then reuse the existing menu and button patterns across rooms. Connect the Map Table entrance and its unfolding transition when that route exists. Roll out the remaining interactions through shared controls, with a separate palette pass for theme switching. Verify touch, keyboard, reduced motion, slow loads and failed actions.
