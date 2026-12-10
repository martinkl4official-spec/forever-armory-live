# Forever Armory for World of Warcraft Forever

Forever Armory is a small in-game companion for Forever EU. Its two panels use the same dark surfaces, gold accents and text-free helm as the web companion.

## Install

1. Extract the archive into `World of Warcraft\_forever_\Interface\AddOns`. The resulting path should end in `AddOns\ForeverArmory\ForeverArmory.toc`.
2. Restart the client if it was open and enable **Forever Armory** in the character selection screen.
3. Use `/fa` to open or close the window. `/fa armory` or `/fa friends` opens a specific panel. Drag the title bar to move it and use Escape to close.

The package targets Forever interface `16001`. [Forever client and install guide](https://elitegrindlab.com/warcraft-forever/addons/) · [TOC format](https://warcraft.wiki.gg/wiki/Interface_version)

## In the game

- **Armory** shows your character model, level, equipped item level and equipment. Hover to inspect an item using the game tooltip. Shift-click with chat input open to insert the item link. **Inspect target** opens Blizzard’s inspection panel for a nearby eligible player.
- **Friends** shows the game’s character friends, with filtering, pagination, online status, whispers and player-triggered party invitations. Use **Open game social** for Battle.net friends, guild and native friend management. [Friend information API](https://warcraft.wiki.gg/wiki/Struct_FriendInfo) · [Party invitation API](https://warcraft.wiki.gg/wiki/API_C_PartyInfo.InviteUnit)
- **Copy web link** selects a URL for copying with Ctrl+C. It opens the public character profile when both name parts are available, or the lookup page otherwise. The character profile uses the web companion’s existing EU lookup. [Forever character naming behavior](https://github.com/ATTWoWAddon/AllTheThings/issues/2630)

The add-on uses the in-game friends list. Forever Armory accounts, web friendships and invitations, saved gear sets, and talent plans remain in the website. The add-on stores the last selected view locally and performs no network requests.

## Package and smoke test

From the repository root, run `python addon/package.py` to rebuild `public/downloads/forever-armory-addon.zip`. Run `lua addon/smoke.lua` with Lua 5.1 or later to exercise the UI against simulated client APIs. In-client verification requires a WoW Forever session.
